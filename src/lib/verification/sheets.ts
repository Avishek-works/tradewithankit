/**
 * Read-only Google Sheets access with a service account (OAuth 2.0 JWT bearer flow).
 * Server-only. No SDK: the JWT is signed with node:crypto (RS256) and exchanged for an access token.
 *
 * Env:
 *   COINSWITCH_SHEET_ID                  the permanent spreadsheet ID (from its URL)
 *   COINSWITCH_SHEET_TAB                 tab name (optional; default in src/config/verification.ts)
 *   GOOGLE_SERVICE_ACCOUNT_EMAIL         …@….iam.gserviceaccount.com — share the sheet with it as Viewer
 *   GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY   the key's "private_key" (PEM; literal \n sequences are accepted)
 *   VERIFY_SHEET_SOURCE=demo             use the built-in DEMO rows instead (dev/tests; refused on production)
 */
import { createSign } from 'node:crypto';
import { env } from '../env';
import { CircuitOpenError, resilientFetch, singleFlight } from '../server/resilient-fetch';
import { COINSWITCH_VERIFICATION as CFG, DEMO_SHEET_ROWS } from '../../config/verification';

/** Distinguishes "the sheet could not be read" from "the user is not in it". */
export class SheetUnavailableError extends Error {
  constructor(
    message: string,
    readonly kind: 'not_configured' | 'auth' | 'not_found' | 'quota' | 'network' | 'empty' | 'schema',
  ) {
    super(message);
  }
}

const SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

export function sheetSource(): 'google' | 'demo' | null {
  if (env('VERIFY_SHEET_SOURCE') === 'demo') {
    return process.env.VERCEL_ENV === 'production' ? null : 'demo';
  }
  return env('COINSWITCH_SHEET_ID') && env('GOOGLE_SERVICE_ACCOUNT_EMAIL') && env('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY') ? 'google' : null;
}

/* ───────────── access token ───────────── */

let tokenCache: { token: string; exp: number } | null = null;

const b64url = (v: string | Buffer) => Buffer.from(v).toString('base64url');

async function accessToken(): Promise<string> {
  if (tokenCache && tokenCache.exp - 60 > Date.now() / 1000) return tokenCache.token;
  const email = env('GOOGLE_SERVICE_ACCOUNT_EMAIL');
  const key = env('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY').replace(/\\n/g, '\n');
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({ iss: email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }));
  let signature: string;
  try {
    signature = createSign('RSA-SHA256').update(`${header}.${claims}`).sign(key, 'base64url');
  } catch {
    throw new SheetUnavailableError('Service-account private key could not be used', 'auth');
  }
  let res: Response;
  try {
    res = await resilientFetch('google-token', TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claims}.${signature}` }),
    }, { timeoutMs: 4000, retries: 1 });
  } catch {
    throw new SheetUnavailableError('Google token endpoint unreachable', 'network');
  }
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !data.access_token) throw new SheetUnavailableError(`Token request failed (${res.status} ${data.error ?? ''})`, 'auth');
  tokenCache = { token: data.access_token, exp: now + (data.expires_in ?? 3600) };
  return data.access_token;
}

/* ───────────── values ───────────── */

let rowsCache: { at: number; rows: string[][] } | null = null;

/** All rows of the configured tab (header row included). Cached for a short time. */
export async function readSheetRows(): Promise<string[][]> {
  // A failed read is remembered for a few seconds, so repeated checks during an outage don't each call Google.
  if (lastFailure && Date.now() - lastFailure.at < CFG.sheetFailureCacheSeconds * 1000) throw lastFailure.error;
  return fetchRows();
}
let lastFailure: { at: number; error: SheetUnavailableError } | null = null;

const fetchRows = singleFlight(async () => {
  try {
    const rows = await loadRows();
    lastFailure = null;
    return rows;
  } catch (err) {
    if (err instanceof SheetUnavailableError) lastFailure = { at: Date.now(), error: err };
    throw err;
  }
});

async function loadRows(): Promise<string[][]> {
  const source = sheetSource();
  if (!source) throw new SheetUnavailableError('Sheet access is not configured', 'not_configured');
  if (source === 'demo') return DEMO_SHEET_ROWS;

  if (rowsCache && Date.now() - rowsCache.at < CFG.sheetCacheSeconds * 1000) return rowsCache.rows;

  const id = env('COINSWITCH_SHEET_ID');
  const tab = env('COINSWITCH_SHEET_TAB', CFG.defaultTab);
  const range = `'${tab.replace(/'/g, "''")}'`; // whole tab; quoted for names with spaces
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/${encodeURIComponent(range)}?valueRenderOption=UNFORMATTED_VALUE&majorDimension=ROWS`;

  let res: Response;
  try {
    const token = await accessToken();
    res = await resilientFetch('google-sheets', url, { headers: { authorization: `Bearer ${token}` } }, { timeoutMs: 5000, retries: 1 });
  } catch (err) {
    if (err instanceof SheetUnavailableError) throw err;
    if (err instanceof CircuitOpenError) throw new SheetUnavailableError(err.message, 'network');
    throw new SheetUnavailableError('Sheets API unreachable', 'network');
  }
  if (res.status === 429) throw new SheetUnavailableError('Sheets API quota exceeded', 'quota');
  if (res.status === 401 || res.status === 403) {
    tokenCache = null;
    throw new SheetUnavailableError(`Sheets API refused access (${res.status}) — is the sheet shared with the service account?`, 'auth');
  }
  if (res.status === 404 || res.status === 400) throw new SheetUnavailableError(`Spreadsheet or tab not found (${res.status})`, 'not_found');
  if (!res.ok) throw new SheetUnavailableError(`Sheets API error ${res.status}`, 'network');

  const data = (await res.json()) as { values?: unknown[][] };
  const rows = (data.values ?? []).map((r) => r.map((c) => (c == null ? '' : String(c))));
  if (rows.length <= CFG.headerRow) throw new SheetUnavailableError('Sheet has no data rows', 'empty');
  rowsCache = { at: Date.now(), rows };
  return rows;
}
