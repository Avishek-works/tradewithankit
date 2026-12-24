/** Request guards shared by every API route: JSON replies, client address, same-origin check, capped body reading. */
import type { APIContext } from 'astro';
import { hashIp } from '../forms/server';
import { logEvent } from './log';
import { rateLimit, type Limit } from './rate-limit';

export const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

/** Largest accepted body. The biggest legitimate form (2,000-character message, any script) stays well under this. */
export const MAX_BODY_BYTES = 16 * 1024;

/** The platform's client address (Vercel sets it; a visitor cannot forge it). One IPv6 home network = one client. */
export function clientIp(ctx: Pick<APIContext, 'clientAddress'>): string {
  let ip = 'unknown';
  try {
    ip = ctx.clientAddress || 'unknown';
  } catch {
    /* no address available */
  }
  if (!ip.includes(':') || ip.startsWith('::ffff:')) return ip.replace('::ffff:', '');
  const [head, tail = ''] = ip.split('::');
  const h = head.split(':').filter(Boolean);
  const t = tail.split(':').filter(Boolean);
  const full = ip.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
  return `${full.slice(0, 4).map((x) => x.toLowerCase().replace(/^0+(?=.)/, '')).join(':')}::/64`;
}
export const clientId = (ctx: Pick<APIContext, 'clientAddress'>) => hashIp(clientIp(ctx));

/** Browsers always send Origin on a POST. Missing, "null", malformed or foreign → refused. */
function sameOrigin(request: Request, url: URL): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  try {
    return new URL(request.headers.get('origin') ?? '').host === url.host;
  } catch {
    return false;
  }
}

export function tooMany(retryAfter: number, message: string) {
  return json(429, { ok: false, error: 'rate_limited', message, retryAfter }, { 'retry-after': String(retryAfter) });
}

/** Checks for POST endpoints. Returns the parsed object, or the response to send. */
export async function guardPost(ctx: APIContext, opts: { bucket: string; limits: Limit[]; message: string }): Promise<{ body: Record<string, unknown>; ip: string } | Response> {
  const { request, url } = ctx;
  const ip = clientId(ctx);
  const route = url.pathname;

  if (!sameOrigin(request, url)) {
    logEvent('forbidden_origin', { ip, route });
    return json(403, { ok: false, error: 'forbidden' });
  }
  if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return json(415, { ok: false, error: 'unsupported' });

  const limit = await rateLimit(opts.bucket, ip, opts.limits);
  if (!limit.ok) {
    logEvent('rate_limited', { ip, route, reason: opts.bucket });
    return tooMany(limit.retryAfter, opts.message);
  }

  const raw = await readCapped(request, MAX_BODY_BYTES);
  if (raw === null) {
    logEvent('payload_too_large', { ip, route });
    return json(413, { ok: false, error: 'too_large', message: 'That request is too large.' });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    body = null;
  }
  if (!isPlainObject(body)) {
    logEvent('bad_request', { ip, route, reason: 'json' });
    return json(400, { ok: false, error: 'bad_request' });
  }
  return { body, ip };
}

export const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Reads at most `max` bytes, whatever Content-Length claims. null = too large. */
async function readCapped(request: Request, max: number): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > max) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}
