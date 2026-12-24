/**
 * Shared key-value access (Upstash Redis / Vercel KV over REST, no SDK). Serverless instances do not share memory,
 * so rate limits and duplicate protection live here in production. Without credentials, or if Redis is down,
 * callers fall back to this instance's memory.
 */
import { env } from '../env';
import { logEvent } from './log';

export type RedisArgs = (string | number)[];

export function redisConfig(): { url: string; token: string } | null {
  const url = env('UPSTASH_REDIS_REST_URL') || env('KV_REST_API_URL');
  const token = env('UPSTASH_REDIS_REST_TOKEN') || env('KV_REST_API_TOKEN');
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

async function post(path: string, body: unknown, timeoutMs: number): Promise<unknown> {
  const c = redisConfig();
  if (!c) throw new Error('store not configured');
  const res = await fetch(c.url + path, {
    method: 'POST',
    headers: { authorization: `Bearer ${c.token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`store ${res.status}`);
  return res.json();
}

type Reply = { result?: unknown; error?: string };
const unwrap = (r: Reply) => {
  if (r.error) throw new Error(`store: ${r.error}`);
  return r.result;
};

export const redis = async (args: RedisArgs, timeoutMs = 5000) => unwrap((await post('', args, timeoutMs)) as Reply);
export const redisPipeline = async (cmds: RedisArgs[], timeoutMs = 1500) => ((await post('/pipeline', cmds, timeoutMs)) as Reply[]).map(unwrap);

/** After a failure, skip Redis for a few seconds so an outage does not add its timeout to every request. */
let skipUntil = 0;

/** Runs a Redis call; undefined = not configured or unavailable (use memory instead). */
export async function tryRedis<T>(fn: () => Promise<T>): Promise<T | undefined> {
  if (!redisConfig() || Date.now() < skipUntil) return undefined;
  try {
    return await fn();
  } catch (err) {
    skipUntil = Date.now() + 5000;
    logEvent('shared_store_unavailable', { reason: (err as Error).name });
    return undefined;
  }
}

/* ───────────── set-once values (duplicate protection, one-time tokens) ───────────── */

const mem = new Map<string, { value: string; exp: number }>();
const memGet = (k: string) => {
  const v = mem.get(k);
  return v && v.exp > Date.now() ? v.value : null;
};
function memSet(k: string, value: string, ttl: number) {
  mem.delete(k);
  mem.set(k, { value, exp: Date.now() + ttl * 1000 });
  if (mem.size > 10_000) {
    const now = Date.now();
    for (const [key, v] of mem) if (v.exp <= now) mem.delete(key);
    while (mem.size > 10_000) mem.delete(mem.keys().next().value!);
  }
}
const PREFIX = 'twa:once:';

/** Stores `value` only if the key is free. Returns null when stored, otherwise the value already there. */
export async function setOnce(key: string, value: string, ttlSeconds: number): Promise<string | null> {
  const local = memGet(key);
  if (local !== null) return local;
  const shared = await tryRedis(async () => {
    const ok = await redis(['SET', PREFIX + key, value, 'NX', 'EX', ttlSeconds], 1500);
    if (ok === 'OK') return { existing: null };
    return { existing: String((await redis(['GET', PREFIX + key], 1500)) ?? value) };
  });
  if (shared?.existing) return shared.existing;
  // Another request on this instance may have claimed it while we were waiting for Redis.
  if (shared === undefined && memGet(key) !== null) return memGet(key);
  if (shared === undefined) memSet(key, value, ttlSeconds);
  return null;
}

export async function overwrite(key: string, value: string, ttlSeconds: number) {
  const done = await tryRedis(() => redis(['SET', PREFIX + key, value, 'EX', ttlSeconds], 1500));
  if (done === undefined) memSet(key, value, ttlSeconds);
}

export async function release(key: string) {
  mem.delete(key);
  await tryRedis(() => redis(['DEL', PREFIX + key], 1500));
}
