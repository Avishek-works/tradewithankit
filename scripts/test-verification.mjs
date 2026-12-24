/**
 * Runs the real CoinSwitch verification code (Google sign-in + Sheets, Telegram, Redis) against local stand-ins.
 * Needs no credentials: npm run test:verify
 * It proves our logic, not the real accounts: those still need a live check once they are supplied.
 */
import { createServer } from 'vite';
import { createVerify, generateKeyPairSync } from 'node:crypto';

let failed = 0, total = 0;
const check = (name, ok, extra = '') => { total++; if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${JSON.stringify(extra)}`}`); };

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
Object.assign(process.env, {
  FORM_SECRET: 'test-secret-test-secret', COINSWITCH_SHEET_ID: 'sheet-1', COINSWITCH_SHEET_TAB: 'Campaign', GOOGLE_SERVICE_ACCOUNT_EMAIL: 'bot@test',
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: privateKey.replace(/\n/g, '\\n'), TELEGRAM_BOT_TOKEN: '123:SECRET', TELEGRAM_VIP_CHAT_ID: '-1001',
  VERIFY_STORE: 'redis', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 'r', VERIFY_SHEET_SOURCE: '', VERIFY_TELEGRAM: '',
});

const g = { status: 200, header: ['CoinSwitch ID', 'Mobile', 'Completed'], rows: [['CS1', 9876543210, true], ['CS2', '+91 98765 43211', false], ['cs3', '9876543212', 'TRUE']], signed: false };
const tg = { ok: true, calls: [] };
const redis = new Map(); const ttls = [];
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (input, init) => {
  const url = new URL(String(input));
  if (url.hostname === 'oauth2.googleapis.com') {
    const [h, c, sig] = init.body.get('assertion').split('.');
    g.signed = createVerify('RSA-SHA256').update(`${h}.${c}`).verify(publicKey, sig, 'base64url') && /spreadsheets\.readonly/.test(Buffer.from(c, 'base64url').toString());
    return json({ access_token: 'tok', expires_in: 3600 });
  }
  if (url.hostname === 'sheets.googleapis.com') g.calls = (g.calls ?? 0) + 1;
  if (url.hostname === 'sheets.googleapis.com') return init.headers.authorization === 'Bearer tok' ? json({ values: [g.header, ...g.rows] }, g.status) : json({}, 401);
  if (url.hostname === 'api.telegram.org') {
    const body = JSON.parse(init.body);
    tg.calls.push({ path: url.pathname, body });
    return tg.ok ? json({ ok: true, result: { invite_link: `https://t.me/+real${tg.calls.length}`, expire_date: body.expire_date } }) : json({ ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 7 } }, 429);
  }
  if (url.hostname === 'redis.test') {
    const [cmd, key, val, ...o] = JSON.parse(init.body);
    if (cmd === 'GET') return json({ result: redis.get(key) ?? null });
    if (cmd === 'SET') { if (o.includes('NX') && redis.has(key)) return json({ result: null }); redis.set(key, val); if (key.includes(':rec:')) ttls.push(o[1]); return json({ result: 'OK' }); }
    if (cmd === 'EVAL') { if (redis.get(o[0]) === o[1]) redis.delete(o[0]); return json({ result: 1 }); }
    if (cmd === 'DEL') redis.delete(key);
    return json({ result: 1 });
  }
  throw new Error(`unexpected request: ${url}`);
};
const quiet = console.error; const logs = [];
console.error = (...a) => logs.push(a.join(' '));

// Time control: moves both the sheet cache (60 s) and the 24-hour rule.
const realNow = Date.now; let offset = 0;
const RealDate = Date;
globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(realNow() + offset); } static now() { return realNow() + offset; } };
const forward = (s) => { offset += s * 1000; };

const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true },
  plugins: [{ name: 'env', resolveId: (id) => (id === 'astro:env/server' ? '\0env' : null), load: (id) => (id === '\0env' ? 'export const getSecret = (k) => process.env[k];' : null) }] });
const { verifyBySubmission, verifyByTicket } = await vite.ssrLoadModule('/src/lib/verification/coinswitch.ts');
const submit = (registeredMobile, accountId) => verifyBySubmission({ registeredMobile, accountId }, { trigger: 'submit', ipHash: 'x' });
const again = (t) => verifyByTicket(t, { trigger: 'recheck', ipHash: 'x' });

const a = await submit('9876543210', 'cs1');
check('Google sign-in: signed with the service account, read-only access', g.signed);
check('TRUE → verified with a Telegram invite', a.state === 'verified' && a.invite?.url === 'https://t.me/+real1', a);
const call = tg.calls[0];
check('Invite: right group, one member, expires in 48 hours', call?.path.endsWith('/createChatInviteLink') && call.body.chat_id === '-1001' && call.body.member_limit === 1 && Math.abs(call.body.expire_date - Date.now() / 1000 - 48 * 3600) < 30, call);
check('Answer never contains the bot token or sheet data', !/SECRET|9876543210|CS1/.test(JSON.stringify(a)));
const a2 = await submit('9876543210', 'CS1');
check('Same person again → same link, no second invite', a2.invite?.url === a.invite?.url && tg.calls.length === 1);
check('FALSE → incomplete, no invite (+91 in the sheet still matches)', (await submit('9876543211', 'CS2')).state === 'incomplete' && tg.calls.length === 1);
check('Right ID with someone else’s mobile → no access', (await submit('9876543211', 'CS1')).state === 'pending' && tg.calls.length === 1);

const n = await submit('9000000001', 'CS9');
check('No match → pending, check again 24 hours after the first attempt', n.state === 'pending' && Math.abs(Date.parse(n.checkAfter) - Date.now() - 24 * 3_600_000) < 5000, n);
forward(23 * 3600);
const n23 = await again(n.ticket);
check('23 h later: still pending, the 24 hours were not restarted', n23.state === 'pending' && n23.checkAfter === n.checkAfter, n23);
g.status = 503; forward(90 * 60);
check('Google down after 24 h → "unavailable", not a failed verification', (await again(n.ticket)).state === 'unavailable');
g.status = 200; forward(61);
check('After 24 h, still no match → final answer', (await again(n.ticket)).state === 'not_found');
g.rows.push(['CS9', '9000000001', 'TRUE']); forward(120);
check('Row added later → the latest sheet is read and access is given', (await again(n.ticket)).state === 'verified');

g.header = ['CoinSwitch ID', 'Phone', 'Completed']; forward(120);
check('Renamed column → "unavailable", never a wrong answer', (await submit('9000000002', 'CS10')).state === 'unavailable');
g.header = ['CoinSwitch ID', 'Mobile', 'Completed']; forward(120);

tg.ok = false;
const t = await submit('9876543212', 'CS3');
check('Telegram down → verified but link pending, with a retry time', t.state === 'invite_error' && t.retryInSeconds === 7, t);
const before429 = tg.calls.length;
check('Trying again too soon → Telegram is not called again', (await again(t.ticket)).state === 'invite_error' && tg.calls.length === before429);
tg.ok = true; forward(8);
check('Retry → invite issued', (await again(t.ticket)).state === 'verified');
check('Two requests at once → only one invite', await (async () => {
  g.rows.push(['CS11', '9000000011', 'TRUE']); forward(120);
  const before = tg.calls.length;
  const r = await Promise.all([submit('9000000011', 'CS11'), submit('9000000011', 'CS11')]);
  return tg.calls.length === before + 1 && r.map((x) => x.state).sort().join() === 'cooldown,verified';
})());
check('Expired links are replaced, but only 3 in total', await (async () => {
  g.rows.push(['CS12', '9000000012', 'TRUE']); forward(120);
  const states = [];
  for (let i = 0; i < 5; i++) { states.push((await submit('9000000012', 'CS12')).state); forward(49 * 3600); }
  return states.join() === 'verified,verified,verified,invite_limit,invite_limit';
})());
check('Records expire: every one is stored with a deletion time', ttls.length > 0 && ttls.every((x) => x === 180 * 86400));
check('Google down: 10 checks in a row reach Google once', await (async () => {
  forward(120); g.status = 503; g.calls = 0;
  for (let i = 0; i < 10; i++) await submit(`90000001${String(i).padStart(2, '0')}`, `CS2${i}0`);
  g.status = 200; forward(120);
  return g.calls <= 2; // one call plus its single retry
})(), g.calls);
check('Forged ticket → refused', (await again(`${'a'.repeat(32)}.${'b'.repeat(43)}`)) === null);
check('Logs never contain the bot token', !logs.some((l) => l.includes('SECRET')));

console.error = quiet;
await vite.close();
console.log(`\n${total - failed}/${total} passed`);
process.exit(failed ? 1 : 0);
