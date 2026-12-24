/**
 * ─────────────────────────────────────────────────────────────
 *  CoinSwitch AUTOMATED VERIFICATION — non-secret configuration
 * ─────────────────────────────────────────────────────────────
 * How it works (all server-side — see src/lib/verification/):
 *   1. The CoinSwitch claim form is submitted and stored exactly like every other claim.
 *   2. The backend reads ONE permanent Google Sheet (same file ID every day; the team replaces
 *      its contents with the latest campaign export) and looks for a row matching the user.
 *   3. Completed = TRUE  → a one-time Telegram invite link to the VIP group is generated.
 *      Completed = FALSE → "campaign steps not completed yet".
 *      Not found        → "data may take time to update — check again after 24 hours".
 *        The 24 hours run from the FIRST unsuccessful attempt and are never restarted.
 *
 * SECRETS (never here — environment variables only, see .env.example):
 *   COINSWITCH_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
 *   TELEGRAM_BOT_TOKEN, TELEGRAM_VIP_CHAT_ID, VERIFY_STORE + UPSTASH/KV credentials.
 * Until those are set, the form keeps working as before: the request is stored and reviewed by the team.
 *
 * ⚠ PLACEHOLDERS: the column names below are DEMO values from the brief. Replace them with the
 * real header names when the client supplies the sheet structure — no code changes needed.
 */

export interface MatchRule {
  /** Field name in the CoinSwitch claim form (src/lib/forms/definitions.ts). */
  field: string;
  /** Header text of the matching column in the sheet (row 1). Case/space-insensitive. */
  column: string;
  /** How both sides are normalised before comparing. */
  normalize: 'mobile' | 'id' | 'text';
}

export const COINSWITCH_VERIFICATION = {
  /** Sheet tab name (env COINSWITCH_SHEET_TAB overrides). DEMO PLACEHOLDER. */
  defaultTab: 'Campaign',
  /** Header row number (1-based). */
  headerRow: 1,

  /**
   * A row matches only if EVERY rule matches the same row. Using two identifiers (registered
   * mobile + CoinSwitch user ID) stops someone unlocking access with another person's number.
   * DEMO PLACEHOLDER column names.
   */
  match: [
    { field: 'registeredMobile', column: 'Mobile', normalize: 'mobile' },
    { field: 'accountId', column: 'CoinSwitch ID', normalize: 'id' },
  ] satisfies MatchRule[],

  /** Column holding the campaign-completion flag. DEMO PLACEHOLDER. */
  completedColumn: 'Completed',
  /** Cell values (case-insensitive) that mean "all steps completed". Anything else = not completed. */
  completedValues: ['TRUE', 'YES', 'Y', '1', 'COMPLETED', 'DONE'],

  /** Hours after the FIRST not-found attempt before "not found" becomes a final answer. */
  waitHours: 24,
  /** Minimum seconds between "Check again" requests for the same verification. */
  recheckCooldownSeconds: 60,
  /** How long the latest sheet read is reused (seconds) — keeps API usage low. */
  sheetCacheSeconds: 60,
  /** After a failed sheet read, wait this long before asking Google again. */
  sheetFailureCacheSeconds: 10,

  /** Telegram invite links: one person each, valid for this many hours. */
  inviteMemberLimit: 1,
  inviteExpiryHours: 48,
  /** Links one verified person can get in total (a new one only after the previous expired). Then: ask support. */
  maxInvitesPerPerson: 3,

  /** Verification records (mobile + user ID) are deleted this many days after their last use. Client to confirm. */
  recordRetentionDays: 180,
} as const;

/**
 * DEMO DATA — used ONLY when VERIFY_SHEET_SOURCE=demo (local development and automated tests).
 * Refused on production deployments. Mirrors the illustrative table from the brief.
 */
export const DEMO_SHEET_ROWS: string[][] = [
  ['CoinSwitch ID', 'Mobile', 'Completed'],
  ['CS10001', '9876543210', 'TRUE'],
  ['CS10002', '9876543211', 'FALSE'],
  ['CS10003', '9876543212', 'TRUE'],
];
