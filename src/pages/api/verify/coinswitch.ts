/**
 * "Check again" for COINSWITCH verification. Takes only the signed ticket returned by
 * /api/submit — never identifiers — so one user cannot query another user's status.
 */
import type { APIRoute } from 'astro';
import { hashIp, rateLimited } from '../../../lib/forms/server';
import { verifyByTicket } from '../../../lib/verification/coinswitch';

export const prerender = false;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export const POST: APIRoute = async ({ request, clientAddress, url }) => {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== url.host) return json(403, { ok: false, error: 'forbidden' });
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return json(415, { ok: false, error: 'unsupported' });

  const ip = clientAddress || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (rateLimited(`verify:${ip}`, [{ max: 6, windowMs: 60_000 }, { max: 30, windowMs: 3_600_000 }])) {
    return json(429, { ok: false, error: 'rate_limited', message: 'Too many checks. Please wait a minute and try again.' });
  }

  let body: { ticket?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, { ok: false, error: 'bad_request' });
  }

  try {
    const result = await verifyByTicket(body.ticket, { trigger: 'recheck', ipHash: hashIp(ip) });
    if (!result) return json(404, { ok: false, error: 'unknown_ticket', message: 'We couldn’t find this verification. Please submit the form again.' });
    return json(200, { ok: true, verification: result });
  } catch (err) {
    console.error('[verify] error', (err as Error).message);
    return json(200, { ok: true, verification: { state: 'unavailable' } });
  }
};

export const ALL: APIRoute = () => json(405, { ok: false, error: 'method_not_allowed' });
