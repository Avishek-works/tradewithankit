/**
 * Durable storage for verification records + audit log. Server-only.
 *
 *   VERIFY_STORE=file     → .data/verification/ (local development only; not durable on Vercel)
 *   VERIFY_STORE=redis    → Upstash Redis / Vercel KV over its REST API (no SDK needed):
 *                           UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 *                           (or Vercel KV's KV_REST_API_URL + KV_REST_API_TOKEN)
 *
 * The browser never holds the authoritative state — it only keeps a signed reference.
 */
import { mkdir, readFile, writeFile, appendFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../env';

export interface Store {
  readonly kind: 'file' | 'redis';
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  /** Acquire a short lock; returns a release function, or null if already held. */
  lock(key: string, ttlSeconds: number): Promise<(() => Promise<void>) | null>;
  audit(entry: Record<string, unknown>): Promise<void>;
}

/* ───────────── file (dev) ───────────── */

function fileStore(): Store {
  const dir = path.resolve(process.cwd(), env('VERIFY_DIR', '.data/verification'));
  const file = path.join(dir, 'records.json');
  const locks = new Map<string, number>();
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn, fn);
    queue = run.catch(() => {});
    return run;
  };
  const readAll = async (): Promise<Record<string, unknown>> => {
    try {
      return JSON.parse(await readFile(file, 'utf8'));
    } catch {
      return {};
    }
  };
  return {
    kind: 'file',
    get: <T>(key: string) => serial(async () => ((await readAll())[key] as T) ?? null),
    set: (key, value) =>
      serial(async () => {
        await mkdir(dir, { recursive: true, mode: 0o700 });
        const all = await readAll();
        all[key] = value;
        const tmp = `${file}.tmp`;
        await writeFile(tmp, JSON.stringify(all, null, 1), { mode: 0o600 });
        await rename(tmp, file);
      }),
    lock: async (key, ttl) => {
      const now = Date.now();
      if ((locks.get(key) ?? 0) > now) return null;
      locks.set(key, now + ttl * 1000);
      return async () => {
        locks.delete(key);
      };
    },
    audit: async (entry) => {
      await mkdir(dir, { recursive: true, mode: 0o700 });
      await appendFile(path.join(dir, 'audit.jsonl'), `${JSON.stringify(entry)}\n`, { mode: 0o600 });
    },
  };
}

/* ───────────── Redis over REST (Upstash / Vercel KV) ───────────── */

function redisStore(url: string, token: string): Store {
  const prefix = env('VERIFY_KEY_PREFIX', 'twa:verify:');
  const cmd = async (args: (string | number)[]) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`store ${res.status}`);
    const data = (await res.json()) as { result?: unknown; error?: string };
    if (data.error) throw new Error(`store: ${data.error}`);
    return data.result;
  };
  return {
    kind: 'redis',
    get: async <T>(key: string) => {
      const raw = await cmd(['GET', prefix + key]);
      return typeof raw === 'string' ? (JSON.parse(raw) as T) : null;
    },
    set: async (key, value) => {
      await cmd(['SET', prefix + key, JSON.stringify(value)]);
    },
    lock: async (key, ttl) => {
      const k = `${prefix}lock:${key}`;
      const ok = await cmd(['SET', k, '1', 'NX', 'EX', ttl]);
      if (ok !== 'OK') return null;
      return async () => {
        await cmd(['DEL', k]).catch(() => {});
      };
    },
    audit: async (entry) => {
      const k = `${prefix}audit`;
      await cmd(['LPUSH', k, JSON.stringify(entry)]);
      await cmd(['LTRIM', k, 0, 49_999]);
    },
  };
}

/**
 * The configured store, or null when none is usable (then the caller falls back to the
 * manual review flow). A file store on Vercel is refused: its disk is not persistent, and
 * the 24-hour rule and duplicate protection would silently break.
 */
export function getStore(): Store | null {
  const kind = env('VERIFY_STORE', 'file');
  if (kind === 'redis') {
    const url = env('UPSTASH_REDIS_REST_URL') || env('KV_REST_API_URL');
    const token = env('UPSTASH_REDIS_REST_TOKEN') || env('KV_REST_API_TOKEN');
    return url && token ? redisStore(url, token) : null;
  }
  if (kind === 'file' && !process.env.VERCEL) return (fileSingleton ??= fileStore());
  return null;
}
/** One file store per process, so its write queue and locks are shared. */
let fileSingleton: Store | null = null;
