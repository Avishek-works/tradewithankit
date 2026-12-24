/**
 * Telegram Bot API — creates individual invite links to the private VIP group. Server-only.
 * Docs: https://core.telegram.org/bots/api#createchatinvitelink
 *
 * Env:
 *   TELEGRAM_BOT_TOKEN     token of the dedicated verification bot (from @BotFather) — never sent to the browser
 *   TELEGRAM_VIP_CHAT_ID   the VIP group's chat ID (supergroups look like -100…)
 *   VERIFY_TELEGRAM=demo   return a clearly fake link instead of calling Telegram (dev/tests; refused on production)
 *
 * The bot only needs to be an administrator of the VIP group with the "Invite users via link"
 * right (can_invite_users). Give it no other admin rights.
 */
import { env } from '../env';
import { CircuitOpenError, openCircuit, resilientFetch } from '../server/resilient-fetch';

export class InviteError extends Error {
  constructor(
    message: string,
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(message);
  }
}

export interface Invite {
  url: string;
  /** Unix seconds. */
  expiresAt: number;
  name: string;
  demo?: boolean;
}

export function telegramMode(): 'live' | 'demo' | null {
  if (env('VERIFY_TELEGRAM') === 'demo') return process.env.VERCEL_ENV === 'production' ? null : 'demo';
  return env('TELEGRAM_BOT_TOKEN') && env('TELEGRAM_VIP_CHAT_ID') ? 'live' : null;
}

/**
 * One invite link that admits a single person and expires after `expiryHours`.
 * (member_limit and creates_join_request cannot be combined, so links are direct-join.)
 */
export async function createInvite(label: string, expiryHours: number, memberLimit: number): Promise<Invite> {
  const mode = telegramMode();
  if (!mode) throw new InviteError('Telegram is not configured');
  const expiresAt = Math.floor(Date.now() / 1000) + Math.round(expiryHours * 3600);
  const name = label.slice(0, 32); // Telegram limit: 0–32 characters

  if (mode === 'demo') {
    return { url: `https://t.me/+DEMO-NOT-A-REAL-INVITE-${name.replace(/[^\w-]/g, '')}`, expiresAt, name, demo: true };
  }

  let res: Response;
  try {
    // Never retried automatically: a lost reply could mean the link was already created.
    res = await resilientFetch('telegram', `https://api.telegram.org/bot${env('TELEGRAM_BOT_TOKEN')}/createChatInviteLink`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: env('TELEGRAM_VIP_CHAT_ID'), name, expire_date: expiresAt, member_limit: memberLimit }),
    }, { timeoutMs: 8000 });
  } catch (err) {
    if (err instanceof CircuitOpenError) throw new InviteError('Telegram paused after repeated failures', err.retryAfterSeconds);
    throw new InviteError('Telegram API unreachable');
  }
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    result?: { invite_link?: string; expire_date?: number };
    description?: string;
    error_code?: number;
    parameters?: { retry_after?: number };
  };
  if (!data.ok || !data.result?.invite_link) {
    if (data.parameters?.retry_after) openCircuit('telegram', data.parameters.retry_after);
    // Never include the request URL (it contains the token) in errors or logs.
    throw new InviteError(`Telegram error ${data.error_code ?? res.status}: ${data.description ?? 'unknown'}`, data.parameters?.retry_after ?? null);
  }
  return { url: data.result.invite_link, expiresAt: data.result.expire_date ?? expiresAt, name };
}
