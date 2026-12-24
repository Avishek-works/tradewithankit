/**
 * Rate limiting. Every check counts in this instance's memory first (free, stops a flood hitting one instance), then in
 * Redis when it is configured (shared by all instances). If Redis is down the memory limit still applies.
 */
import { env } from '../env';
import { redisPipeline, tryRedis } from './kv';

export interface Limit {
  max: number;
  windowSeconds: number;
}
export type LimitResult = { ok: true } | { ok: false; retryAfter: number };

const counters = new Map<string, { n: number; exp: number }>();
const MAX_KEYS = 20_000;

/** Test runs only: raises every limit. Ignored on production deployments. */
function multiplier(): number {
  if (process.env.VERCEL_ENV === 'production') return 1;
  return Math.max(1, Number(env('RATE_LIMIT_MULTIPLIER', '1')) || 1);
}

function countLocal(key: string, exp: number): number {
  const c = counters.get(key);
  const n = c && c.exp > Date.now() ? c.n + 1 : 1;
  counters.set(key, { n, exp });
  if (counters.size > MAX_KEYS) {
    const now = Date.now();
    for (const [k, v] of counters) if (v.exp <= now) counters.delete(k);
    while (counters.size > MAX_KEYS) counters.delete(counters.keys().next().value!);
  }
  return n;
}

/**
 * Counts one hit for `id` in `bucket`. `localOnly` skips Redis (cheap, cached endpoints).
 * Pass only hashed identifiers: the key is stored in Redis.
 */
export async function rateLimit(bucket: string, id: string, limits: Limit[], { localOnly = false } = {}): Promise<LimitResult> {
  const now = Math.floor(Date.now() / 1000);
  const m = multiplier();
  const slots = limits.map((l) => {
    const slot = Math.floor(now / l.windowSeconds);
    const end = (slot + 1) * l.windowSeconds;
    return { max: l.max * m, key: `twa:rl:${bucket}:${l.windowSeconds}:${slot}:${id}`, end, ttl: end - now + 5 };
  });
  const verdict = (counts: number[]): LimitResult => {
    const over = slots.filter((s, i) => counts[i] > s.max);
    return over.length ? { ok: false, retryAfter: Math.max(1, ...over.map((s) => s.end - now)) } : { ok: true };
  };

  const local = verdict(slots.map((s) => countLocal(s.key, s.end * 1000)));
  if (!local.ok || localOnly) return local;

  const replies = await tryRedis(() => redisPipeline(slots.flatMap((s) => [['INCR', s.key], ['EXPIRE', s.key, s.ttl]])));
  return replies ? verdict(slots.map((_, i) => Number(replies[i * 2]) || 0)) : local;
}
