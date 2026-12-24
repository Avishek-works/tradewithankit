/**
 * "Check again" for CoinSwitch verification. Takes only the signed ticket returned by
 * /api/submit — never identifiers — so one user cannot query another user's status.
 */
import type { APIRoute } from 'astro';
import { guardPost, json } from '../../../lib/server/http';
import { logEvent } from '../../../lib/server/log';
import { verifyByTicket } from '../../../lib/verification/coinswitch';

export const prerender = false;

export const POST: APIRoute = async (ctx) => {
  const guard = await guardPost(ctx, {
    bucket: 'verify',
    limits: [{ max: 6, windowSeconds: 60 }, { max: 30, windowSeconds: 3600 }],
    message: 'Too many checks. Please wait a few minutes and try again.',
  });
  if (guard instanceof Response) return guard;
  const { body, ip } = guard;
  const route = ctx.url.pathname;

  try {
    const result = await verifyByTicket(body.ticket, { trigger: 'recheck', ipHash: ip });
    if (!result) {
      logEvent('unknown_ticket', { ip, route });
      return json(404, { ok: false, error: 'unknown_ticket', message: 'We couldn’t find this verification. Please submit the form again.' });
    }
    return json(200, { ok: true, verification: result });
  } catch (err) {
    logEvent('verification_error', { route, reason: (err as Error).name });
    return json(200, { ok: true, verification: { state: 'unavailable' } });
  }
};

export const ALL: APIRoute = () => json(405, { ok: false, error: 'method_not_allowed' }, { allow: 'POST' });
