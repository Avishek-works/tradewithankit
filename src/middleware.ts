/**
 * Runs for the API routes only (pages are static files). A generous per-visitor ceiling on every endpoint, one safe
 * answer for unexpected errors, and security headers. Page headers are set in scripts/security-headers.mjs.
 */
import { defineMiddleware } from 'astro:middleware';
import { clientId, json, tooMany } from './lib/server/http';
import { logEvent } from './lib/server/log';
import { rateLimit } from './lib/server/rate-limit';

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (ctx.isPrerendered || !ctx.url.pathname.startsWith('/api/')) return next();
  const route = ctx.url.pathname;
  let res: Response;
  try {
    const ip = clientId(ctx);
    // Many Indian mobile users share one address, so this only stops floods. Forms have their own, stricter limits.
    const limit = await rateLimit('api', ip, [{ max: 300, windowSeconds: 60 }], { localOnly: true });
    if (limit.ok) res = await next();
    else {
      logEvent('rate_limited', { ip, route, reason: 'api' });
      res = tooMany(limit.retryAfter, 'Too many requests. Please slow down.');
    }
  } catch (err) {
    logEvent('server_error', { route, reason: (err as Error).name });
    res = json(500, { ok: false, error: 'server_error', message: 'Something went wrong on our side. Please try again in a moment.' });
  }
  const out = new Response(res.body, res);
  out.headers.set('x-content-type-options', 'nosniff');
  out.headers.set('cross-origin-resource-policy', 'same-origin');
  out.headers.set('content-security-policy', "default-src 'none'; frame-ancestors 'none'");
  return out;
});
