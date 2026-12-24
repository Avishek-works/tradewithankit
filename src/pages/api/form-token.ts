import type { APIRoute } from 'astro';
import { createFormToken } from '../../lib/forms/server';
import { clientId, json, tooMany } from '../../lib/server/http';
import { logEvent } from '../../lib/server/log';
import { rateLimit } from '../../lib/server/rate-limit';

export const prerender = false;

export const GET: APIRoute = async (ctx) => {
  const ip = clientId(ctx);
  const limit = await rateLimit('token', ip, [{ max: 60, windowSeconds: 60 }]);
  if (!limit.ok) {
    logEvent('rate_limited', { ip, route: ctx.url.pathname, reason: 'token' });
    return tooMany(limit.retryAfter, 'Too many requests. Please wait a minute and try again.');
  }
  return json(200, { token: createFormToken() });
};

export const ALL: APIRoute = () => json(405, { ok: false, error: 'method_not_allowed' }, { allow: 'GET' });
