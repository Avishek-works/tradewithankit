/**
 * Structured security + operations log (one JSON line per event, read in the host's log viewer).
 * Never pass names, phone numbers, emails, account IDs, tokens or keys here: only hashed IPs, routes and reasons.
 */
export type SecurityEvent =
  | 'rate_limited'
  | 'forbidden_origin'
  | 'bad_request'
  | 'payload_too_large'
  | 'honeypot'
  | 'bad_token'
  | 'captcha_failed'
  | 'validation_failed'
  | 'unknown_ticket'
  | 'duplicate_submission'
  | 'storage_failed'
  | 'verification_error'
  | 'circuit_open'
  | 'shared_store_unavailable'
  | 'misconfigured'
  | 'server_error';

const WINDOW_MS = 10 * 60_000;
const counts = new Map<string, { n: number; since: number }>();

/**
 * Logs the 1st, 10th, 100th… repeat of an event from one source within 10 minutes, so a flood cannot also flood
 * the logs. `alert: true` marks sources worth a look (10+ repeats).
 */
export function logEvent(event: SecurityEvent, data: { ip?: string; route?: string; reason?: string; [k: string]: unknown } = {}) {
  const key = `${event}|${data.ip ?? ''}|${data.route ?? ''}|${data.reason ?? ''}`;
  const now = Date.now();
  const c = counts.get(key);
  const cur = c && now - c.since < WINDOW_MS ? c : { n: 0, since: now };
  cur.n += 1;
  counts.set(key, cur);
  if (counts.size > 5000) counts.delete(counts.keys().next().value!);
  if (!/^10*$/.test(String(cur.n))) return;
  console.warn(JSON.stringify({ level: 'warn', type: 'security', event, at: new Date(now).toISOString(), repeats: cur.n, alert: cur.n >= 10, ...data }));
}
