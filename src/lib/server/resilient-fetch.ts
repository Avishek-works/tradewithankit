/**
 * Outgoing calls to third parties: a timeout always, a few backed-off retries where repeating is safe, and a circuit
 * breaker per dependency, so an outage there cannot pile up slow requests or turn into a retry storm.
 */
import { logEvent } from './log';

const THRESHOLD = 4; // failed calls in a row
const COOL_OFF_MS = 30_000;
const circuits = new Map<string, { fails: number; openUntil: number }>();

export class CircuitOpenError extends Error {
  constructor(
    name: string,
    readonly retryAfterSeconds: number,
  ) {
    super(`${name}: paused after repeated failures`);
  }
}

export function openCircuit(name: string, seconds: number) {
  const c = circuits.get(name) ?? { fails: 0, openUntil: 0 };
  circuits.set(name, { ...c, openUntil: Date.now() + seconds * 1000 });
  logEvent('circuit_open', { reason: name, seconds });
}

interface Options {
  timeoutMs?: number;
  /** Extra attempts after a network error or 5xx. Only for calls that are safe to repeat. */
  retries?: number;
}

export async function resilientFetch(name: string, url: string | URL, init: RequestInit = {}, { timeoutMs = 5000, retries = 0 }: Options = {}): Promise<Response> {
  const c = circuits.get(name) ?? { fails: 0, openUntil: 0 };
  circuits.set(name, c);
  const wait = c.openUntil - Date.now();
  if (wait > 0) throw new CircuitOpenError(name, Math.ceil(wait / 1000));

  let res: Response | null = null;
  let error: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    // 300 ms, 600 ms, … with jitter so instances don't retry in step.
    if (attempt) await new Promise((r) => setTimeout(r, 300 * 2 ** (attempt - 1) * (0.5 + Math.random())));
    try {
      res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status < 500) break;
    } catch (err) {
      res = null;
      error = err;
    }
  }

  if (res && res.status < 500) {
    c.fails = 0;
    // The provider asked us to slow down: stop calling it until then.
    if (res.status === 429) openCircuit(name, Math.min(300, Number(res.headers.get('retry-after')) || 30));
    return res;
  }
  c.fails += 1;
  if (c.fails >= THRESHOLD) openCircuit(name, COOL_OFF_MS / 1000);
  if (res) return res;
  throw error;
}

/** Concurrent callers share one in-flight call. */
export function singleFlight<T>(fn: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | null = null;
  return () => (running ??= fn().finally(() => (running = null)));
}
