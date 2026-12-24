import type { APIRoute } from 'astro';
import { createHash } from 'node:crypto';
import { FORMS, isFormId, validateForm, type FormId } from '../../lib/forms/definitions';
import {
  abandonSubmission,
  burnFormToken,
  claimSubmission,
  finishSubmission,
  hashIdentifier,
  makeReference,
  restoreFormToken,
  storeSubmission,
  verifyFormToken,
  verifyTurnstile,
} from '../../lib/forms/server';
import { clientIp, guardPost, isPlainObject, json, tooMany } from '../../lib/server/http';
import { logEvent } from '../../lib/server/log';
import { rateLimit } from '../../lib/server/rate-limit';
import { SITE } from '../../config/site';
import { env } from '../../lib/env';
import { verifyBySubmission, type VerifyResult } from '../../lib/verification/coinswitch';

export const prerender = false;

type Values = Record<string, string | boolean>;

/** CoinSwitch only: automated campaign verification after the request is safely stored. */
async function verification(formId: FormId, values: Values, ipHash: string, reference: string): Promise<VerifyResult | undefined> {
  if (formId !== 'coinswitch-claim') return undefined;
  try {
    return await verifyBySubmission(values, { trigger: 'submit', ipHash, reference });
  } catch (err) {
    logEvent('verification_error', { route: '/api/submit', reason: (err as Error).name });
    return { state: 'unavailable' };
  }
}

/** Limits per phone number / email, so changing IP address does not help someone hammer one person's details. */
async function identifierLimit(formId: FormId, values: Values) {
  const ids = ['registeredMobile', 'mobile', 'email'].map((k) => values[k]).filter((v): v is string => typeof v === 'string' && v !== '');
  for (const id of new Set(ids)) {
    const r = await rateLimit(`id:${formId}`, hashIdentifier(id), [{ max: 6, windowSeconds: 3600 }, { max: 15, windowSeconds: 86_400 }]);
    if (!r.ok) return r;
  }
  return null;
}

export const POST: APIRoute = async (ctx) => {
  // Per-IP limits (defaults 5/min, 20/hour), adjustable by environment.
  const perMin = Math.max(1, Number(env('SUBMIT_LIMIT_PER_MINUTE', '5')) || 5);
  const perHour = Math.max(1, Number(env('SUBMIT_LIMIT_PER_HOUR', '20')) || 20);
  const guard = await guardPost(ctx, {
    bucket: 'submit',
    limits: [{ max: perMin, windowSeconds: 60 }, { max: perHour, windowSeconds: 3600 }],
    message: 'Too many attempts. Please wait a few minutes and try again.',
  });
  if (guard instanceof Response) return guard;
  const { body, ip } = guard;
  const route = ctx.url.pathname;

  const { formId, values, token, website, idempotencyKey, turnstileToken, page } = body;
  if (!isFormId(formId) || !isPlainObject(values)) {
    logEvent('bad_request', { ip, route, reason: 'shape' });
    return json(400, { ok: false, error: 'bad_request' });
  }

  // Honeypot: humans never see or fill the "website" field. Pretend success, store nothing.
  if (website !== undefined && website !== '') {
    logEvent('honeypot', { ip, route });
    return json(200, { ok: true, reference: makeReference(formId) });
  }

  const tokenCheck = verifyFormToken(token);
  if (!tokenCheck.ok) {
    logEvent('bad_token', { ip, route, reason: tokenCheck.reason });
    return json(400, {
      ok: false,
      error: 'token',
      message:
        tokenCheck.reason === 'too-fast'
          ? 'That was quick! Please check your details and submit again.'
          : 'Your session expired. Please submit again.',
      retry: true,
    });
  }

  const result = validateForm(formId, values);
  if (!result.ok) {
    logEvent('validation_failed', { ip, route, reason: formId });
    return json(422, { ok: false, error: 'validation', errors: result.errors });
  }

  if (!(await verifyTurnstile(turnstileToken, clientIp(ctx)))) {
    logEvent('captcha_failed', { ip, route });
    return json(400, { ok: false, error: 'captcha', message: 'Please complete the verification and try again.' });
  }

  const idLimit = await identifierLimit(formId, result.values);
  if (idLimit && !idLimit.ok) {
    logEvent('rate_limited', { ip, route, reason: `identifier:${formId}` });
    return tooMany(idLimit.retryAfter, 'We’ve already received several requests with these details. Please try again later or message us on WhatsApp.');
  }

  // Same identical details from the same visitor (another tab, a double tap that got past the
  // client lock, a resend after a lost response) → the original reference, never a second record.
  const contentHash = createHash('sha256')
    .update(`${ip}|${JSON.stringify(Object.entries(result.values).sort(([a], [b]) => a.localeCompare(b)))}`)
    .digest('hex');
  const keys = [`${formId}:content:${contentHash}`];
  if (typeof idempotencyKey === 'string' && /^[\w-]{8,64}$/.test(idempotencyKey)) keys.push(`${formId}:${ip}:${idempotencyKey}`);
  const claim = await claimSubmission(keys);
  if (claim.state === 'pending') return json(409, { ok: false, error: 'in_progress', message: 'We’re already saving this request. Please wait a few seconds.' }, { 'retry-after': '5' });
  if (claim.state === 'done') {
    logEvent('duplicate_submission', { ip, route, reason: formId });
    return json(200, { ok: true, reference: claim.reference, duplicate: true, verification: await verification(formId, result.values, ip, claim.reference) });
  }

  // One token, one stored submission: a script cannot collect a token once and reuse it.
  if (!(await burnFormToken(token as string))) {
    await abandonSubmission(keys);
    logEvent('bad_token', { ip, route, reason: 'reused' });
    return json(400, { ok: false, error: 'token', message: 'Your session expired. Please submit again.', retry: true });
  }

  const reference = makeReference(formId);
  try {
    await storeSubmission({
      site: SITE.handle,
      reference,
      formId,
      partner: FORMS[formId].partner ?? null,
      submittedAt: new Date().toISOString(),
      values: result.values,
      meta: {
        ipHash: ip,
        userAgent: (ctx.request.headers.get('user-agent') ?? '').slice(0, 200),
        page: typeof page === 'string' ? page.slice(0, 200) : null,
      },
    });
  } catch (err) {
    await Promise.all([abandonSubmission(keys), restoreFormToken(token as string)]);
    logEvent('storage_failed', { route, reason: (err as Error).name });
    return json(500, { ok: false, error: 'storage', message: 'We couldn’t save your request just now. Please try again in a moment.' });
  }

  await finishSubmission(keys, reference);
  return json(200, { ok: true, reference, verification: await verification(formId, result.values, ip, reference) });
};

export const ALL: APIRoute = () => json(405, { ok: false, error: 'method_not_allowed' }, { allow: 'POST' });
