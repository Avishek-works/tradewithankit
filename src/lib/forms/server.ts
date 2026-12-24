/**
 * Server-only helpers for form handling: anti-spam tokens, duplicate protection
 * and storage drivers. Never import this from browser code.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../env';
import { SITE } from '../../config/site';
import { overwrite, release, setOnce } from '../server/kv';
import { logEvent } from '../server/log';
import { resilientFetch } from '../server/resilient-fetch';

/* ───────────── signed time tokens (bot friction) ───────────── */

const usable = (s: string) => s.length >= 16 && s !== 'change-me-to-a-long-random-string';
/** False on production without a real FORM_SECRET: anything that must stay valid across instances is then switched off. */
export const hasStableSecret = () => process.env.VERCEL_ENV !== 'production' || usable(env('FORM_SECRET'));

let devSecret: string | null = null;
function secret(): string {
  const s = env('FORM_SECRET');
  if (usable(s)) return s;
  // Fallback: random per process. Fine for dev; in production tokens then fail between instances, so it is logged.
  if (process.env.VERCEL_ENV === 'production') logEvent('misconfigured', { reason: 'FORM_SECRET missing or too short' });
  devSecret ??= randomBytes(32).toString('hex');
  return devSecret as string;
}

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url');

/** HMAC of any value with the site secret (used for opaque, tamper-proof references). */
export const signValue = (value: string) => sign(value);
export function verifySignedValue(value: string, signature: string): boolean {
  const a = Buffer.from(sign(value));
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createFormToken(): string {
  const payload = `${Date.now()}.${randomBytes(8).toString('base64url')}`;
  return `${payload}.${sign(payload)}`;
}

/** Valid if signature matches and it was issued 2.5 s – 3 h ago. */
export function verifyFormToken(token: unknown): { ok: boolean; reason?: string } {
  if (typeof token !== 'string') return { ok: false, reason: 'missing' };
  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, reason: 'malformed' };
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(parts[2]);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false, reason: 'signature' };
  const age = Date.now() - Number(parts[0]);
  if (!Number.isFinite(age) || age < 2500) return { ok: false, reason: 'too-fast' };
  if (age > 3 * 60 * 60 * 1000) return { ok: false, reason: 'expired' };
  return { ok: true };
}

/** Each token admits one stored submission. False = already used. */
export const burnFormToken = async (token: string) => (await setOnce(tokenKey(token), '1', 3 * 3600)) === null;
export const restoreFormToken = (token: string) => release(tokenKey(token));
const tokenKey = (token: string) => `token:${createHash('sha256').update(token).digest('hex').slice(0, 32)}`;

/* ───────────── duplicate protection (shared across instances) ───────────── */

const DAY = 24 * 3600;
const PENDING = 'pending';
export type Claim = { state: 'new' } | { state: 'pending' } | { state: 'done'; reference: string };

/** Reserves the keys for one submission. `pending` = an identical request is being stored right now. */
export async function claimSubmission(keys: string[]): Promise<Claim> {
  const taken: string[] = [];
  for (const k of keys) {
    const existing = await setOnce(k, PENDING, 45);
    if (existing === null) {
      taken.push(k);
      continue;
    }
    await Promise.all(taken.map(release));
    return existing === PENDING ? { state: 'pending' } : { state: 'done', reference: existing };
  }
  return { state: 'new' };
}
export const finishSubmission = (keys: string[], reference: string) => Promise.all(keys.map((k) => overwrite(k, reference, DAY)));
export const abandonSubmission = (keys: string[]) => Promise.all(keys.map(release));

/* ───────────── helpers ───────────── */

export function hashIp(ip: string): string {
  return createHash('sha256').update(`${secret()}:${ip}`).digest('hex').slice(0, 16);
}
/** One-way key for limiting by phone number or email without storing either. */
export const hashIdentifier = (value: string) => hashIp(`id:${value.toLowerCase()}`);

export function makeReference(formId: string): string {
  const prefixes: Record<string, string> = { 'upstox-claim': 'UPX', 'shark-claim': 'SHK', 'coinswitch-claim': 'CSW' };
  const prefix = prefixes[formId] ?? 'MSG';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(6);
  let code = '';
  for (const b of bytes) code += alphabet[b % alphabet.length];
  return `${SITE.refPrefix}-${prefix}-${code}`;
}

/* ───────────── Cloudflare Turnstile (optional) ───────────── */

export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  const key = env('TURNSTILE_SECRET_KEY');
  if (!key) return true; // not configured
  if (typeof token !== 'string' || !token) return false;
  try {
    const res = await resilientFetch('turnstile', 'https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: key, response: token.slice(0, 2048), remoteip: ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

/* ───────────── storage drivers ───────────── */

export interface SubmissionRecord {
  /** Which website the submission came from (lets several sites share one webhook / CRM). */
  site: string;
  reference: string;
  formId: string;
  partner: string | null;
  submittedAt: string;
  values: Record<string, string | boolean>;
  meta: { ipHash: string; userAgent: string; page: string | null };
}

async function fileDriver(rec: SubmissionRecord) {
  const dir = path.resolve(process.cwd(), env('SUBMISSIONS_DIR', '.data/submissions'));
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await appendFile(path.join(dir, `${rec.formId}.jsonl`), `${JSON.stringify(rec)}\n`, { encoding: 'utf8', mode: 0o600 });
}

/** Submissions often end up in a spreadsheet: text starting with = + - @ would run there as a formula, so quote it. */
export const inertText = <T,>(v: T): T | string => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

async function webhookDriver(record: SubmissionRecord) {
  const url = env('SUBMISSIONS_WEBHOOK_URL');
  if (!url) throw new Error('SUBMISSIONS_WEBHOOK_URL is not set');
  if (process.env.VERCEL_ENV === 'production' && !url.startsWith('https://')) throw new Error('SUBMISSIONS_WEBHOOK_URL must use https');
  const rec = { ...record, values: Object.fromEntries(Object.entries(record.values).map(([k, v]) => [k, inertText(v)])) };
  const token = env('SUBMISSIONS_WEBHOOK_SECRET');
  // Not retried: a second attempt could store the request twice.
  const res = await resilientFetch('submissions-webhook', url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(rec),
  }, { timeoutMs: 8000 });
  if (!res.ok) throw new Error(`Webhook responded ${res.status}`);
}

/** Persists a submission. Throws if storage fails — the API then reports an error (never a false success). */
export async function storeSubmission(rec: SubmissionRecord) {
  const driver = env('SUBMISSIONS_DRIVER', 'file');
  if (driver === 'webhook') return webhookDriver(rec);
  if (driver === 'file+webhook') {
    await fileDriver(rec);
    return webhookDriver(rec);
  }
  return fileDriver(rec);
}
