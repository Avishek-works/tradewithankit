/**
 * CoinSwitch campaign verification — server-only orchestration.
 * Sheet lookup → TRUE / FALSE / not found (24-hour window) → Telegram VIP invite.
 * Configuration: src/config/verification.ts. Never returns sheet contents or raw API errors.
 */
import { createHash } from 'node:crypto';
import { COINSWITCH_VERIFICATION as CFG, type MatchRule } from '../../config/verification';
import { normaliseIndianMobile } from '../forms/definitions';
import { hasStableSecret, signValue, verifySignedValue } from '../forms/server';
import { readSheetRows, sheetSource, SheetUnavailableError } from './sheets';
import { createInvite, InviteError, telegramMode } from './telegram';
import { getStore, type Store } from './store';

export type VerifyState =
  | 'verified' // campaign completed, invite link ready
  | 'invite_error' // completed, but Telegram could not create the link right now (retry)
  | 'invite_limit' // verified, but this person already had the maximum number of links → support
  | 'incomplete' // found, completion flag is not TRUE
  | 'pending' // not found yet, still inside the 24-hour window
  | 'not_found' // not found after the 24-hour window
  | 'unavailable' // sheet could not be read (temporary — NOT a failed verification)
  | 'cooldown' // "Check again" pressed too soon
  | 'manual'; // automation not configured — request stored for the team, as before

export interface VerifyResult {
  state: VerifyState;
  /** Signed reference for "Check again" (never contains identifiers). */
  ticket?: string;
  invite?: { url: string; expiresAt: string; demo?: boolean };
  /** ISO time after which a not-found result becomes final. */
  checkAfter?: string;
  retryInSeconds?: number;
}

interface VerificationRecord {
  id: string;
  /** Normalised identifiers — needed to re-check the sheet later. */
  identifiers: Record<string, string>;
  createdAt: string;
  /** Anchor of the 24-hour window. Set once, on the first not-found result, and never reset. */
  firstNotFoundAt: string | null;
  lastCheckAt: string | null;
  checks: number;
  status: 'new' | 'verified' | 'incomplete' | 'pending' | 'not_found';
  references: string[];
  invite: { url: string; expiresAt: number; createdAt: string; name: string; demo?: boolean } | null;
  invitesCreated: number;
  /** After a Telegram failure: no new attempt before this time. */
  inviteRetryAt?: string | null;
}

/* ───────────── helpers ───────────── */

const RETENTION = CFG.recordRetentionDays * 86_400;

const norm = (rule: MatchRule['normalize'], v: string) => {
  const s = String(v ?? '').trim();
  if (rule === 'mobile') return normaliseIndianMobile(s);
  if (rule === 'id') return s.replace(/\s+/g, '').toUpperCase();
  return s.replace(/\s+/g, ' ').toLowerCase();
};
const headerKey = (h: string) => h.replace(/\s+/g, ' ').trim().toLowerCase();

export function automationReady(): boolean {
  return Boolean(sheetSource() && telegramMode() && getStore() && hasStableSecret());
}

/** Identifiers from the submitted form, or null if a configured field is missing. */
export function identifiersFrom(values: Record<string, unknown>): Record<string, string> | null {
  const out: Record<string, string> = {};
  for (const r of CFG.match) {
    const v = norm(r.normalize, String(values[r.field] ?? ''));
    if (!v) return null;
    out[r.field] = v;
  }
  return out;
}

const recordIdFor = (ids: Record<string, string>) =>
  createHash('sha256')
    .update(signValue(`coinswitch|${CFG.match.map((r) => ids[r.field]).join('|')}`))
    .digest('hex')
    .slice(0, 32);

const ticketFor = (id: string) => `${id}.${signValue(`ticket|${id}`)}`;
export function recordIdFromTicket(ticket: unknown): string | null {
  if (typeof ticket !== 'string' || !/^[a-f0-9]{32}\.[\w-]{20,}$/.test(ticket)) return null;
  const [id, sig] = ticket.split('.');
  return verifySignedValue(`ticket|${id}`, sig) ? id : null;
}

type Lookup = { found: false } | { found: true; completed: boolean };

function lookup(rows: string[][], ids: Record<string, string>): Lookup {
  const header = rows[CFG.headerRow - 1].map(headerKey);
  const col = (name: string) => header.indexOf(headerKey(name));
  const matchCols = CFG.match.map((r) => ({ r, i: col(r.column) }));
  const doneCol = col(CFG.completedColumn);
  const missing = [...matchCols.filter((m) => m.i < 0).map((m) => m.r.column), ...(doneCol < 0 ? [CFG.completedColumn] : [])];
  if (missing.length) throw new SheetUnavailableError(`Sheet is missing column(s): ${missing.join(', ')}`, 'schema');

  const truthy = new Set(CFG.completedValues.map((v) => v.toUpperCase()));
  let found = false;
  for (const row of rows.slice(CFG.headerRow)) {
    if (!matchCols.every(({ r, i }) => norm(r.normalize, row[i] ?? '') === ids[r.field])) continue;
    found = true;
    if (truthy.has(String(row[doneCol] ?? '').trim().toUpperCase())) return { found: true, completed: true };
  }
  return found ? { found: true, completed: false } : { found: false };
}

/* ───────────── main ───────────── */

interface Ctx {
  trigger: 'submit' | 'recheck';
  ipHash: string;
  reference?: string;
}

/** Verify by submitted form values (first submission). */
export async function verifyBySubmission(values: Record<string, unknown>, ctx: Ctx): Promise<VerifyResult> {
  const store = getStore();
  const ids = identifiersFrom(values);
  if (!automationReady() || !store || !ids) return { state: 'manual' };
  return run(store, recordIdFor(ids), ids, ctx);
}

/** Verify again by ticket ("Check again"). */
export async function verifyByTicket(ticket: unknown, ctx: Ctx): Promise<VerifyResult | null> {
  const store = getStore();
  if (!automationReady() || !store) return { state: 'manual' };
  const id = recordIdFromTicket(ticket);
  if (!id) return null;
  const rec = await store.get<VerificationRecord>(`rec:${id}`);
  if (!rec) return null;
  return run(store, id, rec.identifiers, ctx);
}

async function run(store: Store, id: string, ids: Record<string, string>, ctx: Ctx): Promise<VerifyResult> {
  const ticket = ticketFor(id);
  // Longer than the slowest path (Google sign-in + sheet + Telegram, with their retries).
  const release = await store.lock(id, 45);
  if (!release) return { state: 'cooldown', ticket, retryInSeconds: 5 };

  const now = new Date();
  const audit = (outcome: string, extra: Record<string, unknown> = {}) =>
    store.audit({ at: now.toISOString(), flow: 'coinswitch', record: id.slice(0, 12), trigger: ctx.trigger, outcome, ip: ctx.ipHash, ref: ctx.reference ?? null, ...extra }).catch(() => {});

  try {
    const rec: VerificationRecord = (await store.get<VerificationRecord>(`rec:${id}`)) ?? {
      id,
      identifiers: ids,
      createdAt: now.toISOString(),
      firstNotFoundAt: null,
      lastCheckAt: null,
      checks: 0,
      status: 'new',
      references: [],
      invite: null,
      invitesCreated: 0,
    };
    if (ctx.reference && !rec.references.includes(ctx.reference)) rec.references = [...rec.references, ctx.reference].slice(-10);

    // Already verified with a link that is still valid → return the same link (no new link per click).
    const validInvite = rec.invite && rec.invite.expiresAt - 60 > now.getTime() / 1000 ? rec.invite : null;
    if (rec.status === 'verified' && validInvite) {
      await store.set(`rec:${id}`, rec, RETENTION);
      await audit('verified_reused_invite');
      return verified(ticket, validInvite);
    }

    // Abuse guard for "Check again" (submit path is already rate-limited per IP).
    if (ctx.trigger === 'recheck' && rec.lastCheckAt && rec.status !== 'verified') {
      const since = (now.getTime() - Date.parse(rec.lastCheckAt)) / 1000;
      if (since < CFG.recheckCooldownSeconds) {
        await audit('cooldown');
        return { state: 'cooldown', ticket, retryInSeconds: Math.ceil(CFG.recheckCooldownSeconds - since), ...pendingInfo(rec) };
      }
    }

    // Completed earlier (e.g. Telegram failed or the link expired): skip the sheet, issue a link.
    if (rec.status !== 'verified') {
      let result: Lookup;
      try {
        result = lookup(await readSheetRows(), ids);
      } catch (err) {
        const kind = err instanceof SheetUnavailableError ? err.kind : 'unknown';
        console.error('[verify] sheet unavailable:', kind, (err as Error).message);
        await audit('sheet_unavailable', { reason: kind });
        // Do not touch the status or the 24-hour anchor — this is not a verification result.
        // Save the record itself (status unchanged) so “Try again” works with the same ticket.
        await store.set(`rec:${id}`, rec, RETENTION);
        return { state: 'unavailable', ticket };
      }

      rec.checks += 1;
      rec.lastCheckAt = now.toISOString();

      if (!result.found) {
        rec.firstNotFoundAt ??= now.toISOString();
        const final = now.getTime() - Date.parse(rec.firstNotFoundAt) >= CFG.waitHours * 3_600_000;
        rec.status = final ? 'not_found' : 'pending';
        await store.set(`rec:${id}`, rec, RETENTION);
        await audit(rec.status);
        return final ? { state: 'not_found', ticket } : { state: 'pending', ticket, ...pendingInfo(rec) };
      }
      if (!result.completed) {
        rec.status = 'incomplete';
        await store.set(`rec:${id}`, rec, RETENTION);
        await audit('incomplete');
        return { state: 'incomplete', ticket };
      }
      rec.status = 'verified';
    }

    // Verified → create a single-use, expiring invite link.
    if (rec.invitesCreated >= CFG.maxInvitesPerPerson) {
      await store.set(`rec:${id}`, rec, RETENTION);
      await audit('invite_limit');
      return { state: 'invite_limit', ticket };
    }
    const wait = rec.inviteRetryAt ? Math.ceil((Date.parse(rec.inviteRetryAt) - now.getTime()) / 1000) : 0;
    if (wait > 0) return { state: 'invite_error', ticket, retryInSeconds: wait };
    try {
      const inv = await createInvite(`TWA CSW ${id.slice(0, 8)} ${rec.invitesCreated + 1}`, CFG.inviteExpiryHours, CFG.inviteMemberLimit);
      rec.invite = { ...inv, createdAt: now.toISOString() };
      rec.invitesCreated += 1;
      rec.inviteRetryAt = null;
      await store.set(`rec:${id}`, rec, RETENTION);
      await audit('verified_invite_created', { invites: rec.invitesCreated, demo: inv.demo ?? false });
      return verified(ticket, rec.invite);
    } catch (err) {
      console.error('[verify] invite failed:', (err as Error).message);
      rec.invite = null;
      const retryIn = (err instanceof InviteError && err.retryAfterSeconds) || 30;
      rec.inviteRetryAt = new Date(now.getTime() + retryIn * 1000).toISOString();
      await store.set(`rec:${id}`, rec, RETENTION); // stays "verified" — the next check only retries Telegram
      await audit('invite_error', { retryAfter: err instanceof InviteError ? err.retryAfterSeconds : null });
      return { state: 'invite_error', ticket, retryInSeconds: retryIn };
    }
  } finally {
    await release();
  }
}

function pendingInfo(rec: VerificationRecord): Pick<VerifyResult, 'checkAfter'> {
  return rec.firstNotFoundAt ? { checkAfter: new Date(Date.parse(rec.firstNotFoundAt) + CFG.waitHours * 3_600_000).toISOString() } : {};
}

function verified(ticket: string, inv: NonNullable<VerificationRecord['invite']>): VerifyResult {
  return { state: 'verified', ticket, invite: { url: inv.url, expiresAt: new Date(inv.expiresAt * 1000).toISOString(), ...(inv.demo ? { demo: true } : {}) } };
}
