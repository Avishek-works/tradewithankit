/**
 * API abuse tests. Starts its own local server with NORMAL limits, a temporary data folder and a stand-in for Redis,
 * and never touches the live site: npm run test:security
 */
import { spawn } from 'node:child_process';
import { createServer, request } from 'node:http';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer as vite } from 'vite';

let failed = 0, total = 0;
const check = (name, ok, extra = '') => { total++; if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${ok ? '' : JSON.stringify(extra)}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const data = mkdtempSync(path.join(tmpdir(), 'twa-sec-'));

/* ── Redis stand-in shared by the module tests ── */
const db = new Map(); let redisUp = true, redisCalls = 0;
const run = ([c, k, ...a]) => {
  if (c === 'INCR') { const n = Number(db.get(k) ?? 0) + 1; db.set(k, String(n)); return n; }
  if (c === 'SET') { if (a.includes('NX') && db.has(k)) return null; db.set(k, a[0]); return 'OK'; }
  if (c === 'GET') return db.get(k) ?? null;
  if (c === 'DEL') return Number(db.delete(k));
  return 1;
};
const redis = createServer((req, res) => {
  let b = ''; req.on('data', (d) => (b += d)).on('end', () => {
    redisCalls++;
    if (!redisUp) return res.writeHead(500).end();
    const body = JSON.parse(b);
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(req.url === '/pipeline' ? body.map((c) => ({ result: run(c) })) : { result: run(body) }));
  });
});
await new Promise((r) => redis.listen(0, r));

/* ── 1. modules: two "instances" sharing one Redis, outages, circuit breaker ── */
const quiet = console.warn; const logs = []; console.warn = (m) => logs.push(String(m));
Object.assign(process.env, { UPSTASH_REDIS_REST_URL: `http://localhost:${redis.address().port}`, UPSTASH_REDIS_REST_TOKEN: 't', FORM_SECRET: 'security-test-secret-0123456789' });
const instance = () => vite({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true }, plugins: [{ name: 'env', resolveId: (id) => (id === 'astro:env/server' ? '\0env' : null), load: (id) => (id === '\0env' ? 'export const getSecret = (k) => process.env[k];' : null) }] });
const [A, B] = await Promise.all([instance(), instance()]);
const load = (m) => Promise.all([A, B].map((v) => v.ssrLoadModule(m)));
{
  const [a, b] = await load('/src/lib/server/rate-limit.ts');
  const lim = [{ max: 4, windowSeconds: 3600 }];
  const r = []; for (let i = 0; i < 6; i++) r.push((await (i % 2 ? b : a).rateLimit('t', 'x', lim)).ok);
  check('Rate limit is shared by two server instances (4 allowed in total, not 4 each)', r.join() === 'true,true,true,true,false,false', r);
  const [ka, kb] = await load('/src/lib/server/kv.ts');
  check('Duplicate protection is shared by two instances', (await ka.setOnce('k', 'REF-1', 60)) === null && (await kb.setOnce('k', 'REF-2', 60)) === 'REF-1');
  const [fa, fb] = await load('/src/lib/forms/server.ts');
  const tok = fa.createFormToken();
  check('Form token works once, on any instance', (await fa.burnFormToken(tok)) === true && (await fb.burnFormToken(tok)) === false);
  check('Spreadsheet formulas are neutralised before the webhook', fa.inertText('=HYPERLINK("x")') === '\'=HYPERLINK("x")' && fa.inertText('Hello = you') === 'Hello = you');
  redisUp = false;
  const down = []; const t0 = Date.now(); for (let i = 0; i < 6; i++) down.push((await a.rateLimit('t2', 'y', lim)).ok);
  check('Redis down: requests still served, still limited per instance, no pile-up', down.join() === 'true,true,true,true,false,false' && Date.now() - t0 < 3000, down);
  redisUp = true;
}
{
  let hits = 0, mode = 500;
  const dep = createServer((_q, s) => { hits++; if (mode === 'hang') return; s.writeHead(mode).end('{}'); });
  await new Promise((r) => dep.listen(0, r));
  const url = `http://localhost:${dep.address().port}`;
  const { resilientFetch } = await A.ssrLoadModule('/src/lib/server/resilient-fetch.ts');
  await resilientFetch('dep', url, {}, { retries: 1 });
  check('Failing dependency: one backed-off retry, no more', hits === 2, hits);
  for (let i = 0; i < 20; i++) await resilientFetch('dep', url).catch(() => {});
  check('Failing dependency: circuit opens after 4 failures, 20 more calls reach it only 3 times', hits === 5, hits);
  mode = 'hang'; const t = Date.now(); const e = await resilientFetch('slow', url, {}, { timeoutMs: 400 }).catch((x) => x.name);
  check('Hanging dependency: cut off by the timeout', e === 'TimeoutError' && Date.now() - t < 1500, e);
  mode = 429; hits = 0; await resilientFetch('busy', url); const e2 = await resilientFetch('busy', url).catch((x) => x.name);
  check('"Too many requests" from a dependency: we stop calling it', hits === 1 && e2 === 'Error' || e2 === 'CircuitOpenError', e2);
  dep.closeAllConnections(); dep.close();
}
const L = logs.join('\n');
check('Security log: events recorded as JSON', logs.some((l) => JSON.parse(l).event === 'circuit_open') && logs.some((l) => JSON.parse(l).event === 'shared_store_unavailable'));
console.warn = quiet;
await Promise.all([A.close(), B.close()]);

/* ── 2. the running API, normal limits ── */
const port = 4391;
let out = '';
const srv = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'dev', '--port', String(port)], {
  env: { ...process.env, UPSTASH_REDIS_REST_URL: '', UPSTASH_REDIS_REST_TOKEN: '', SUBMISSIONS_DIR: `${data}/submissions`, VERIFY_DIR: `${data}/verification`, VERIFY_SHEET_SOURCE: 'demo', VERIFY_TELEGRAM: 'demo', RATE_LIMIT_MULTIPLIER: '', SUBMIT_LIMIT_PER_MINUTE: '', SUBMIT_LIMIT_PER_HOUR: '1000' },
});
srv.stdout.on('data', (d) => (out += d)); srv.stderr.on('data', (d) => (out += d));
const base = `http://127.0.0.1:${port}`;
/** One visitor = one loopback address, so each group of tests has its own quota and they can run side by side. */
const visitor = (ip) => {
  const send = (method, p, body, headers = {}) => new Promise((done, fail) => {
    const req = request({ host: '127.0.0.1', port, path: p, method, localAddress: ip, headers }, (res) => {
      let t = ''; res.on('data', (d) => (t += d)).on('end', () => done({ status: res.statusCode, headers: new Headers(res.headers), text: async () => t, json: async () => JSON.parse(t) }));
    });
    req.on('error', fail);
    if (Array.isArray(body)) { body.forEach((c) => req.write(c)); req.end(); } else req.end(body);
  });
  const post = (p, body, headers = {}) => send('POST', p, typeof body === 'string' || Array.isArray(body) ? body : JSON.stringify(body), { 'content-type': 'application/json', origin: base, ...headers });
  const token = async () => { const t = (await (await send('GET', '/api/form-token')).json()).token; await sleep(2700); return t; };
  return { send, post, token };
};
/** Per-minute limits reset on the minute: don't start counting right before that. */
const roomInMinute = async (s = 15) => { const left = 60_000 - (Date.now() % 60_000); if (left < s * 1000) await sleep(left + 100); };
const stored = () => { try { return readdirSync(`${data}/submissions`).flatMap((f) => readFileSync(`${data}/submissions/${f}`, 'utf8').trim().split('\n')); } catch { return []; } };
const contact = (n) => ({ name: 'Test User', email: `t${n}@example.com`, topic: 'offers', message: `Security test message ${n}`, consent: true });

try {
  for (let i = 0; i < 60; i++) { if (await fetch(`${base}/api/form-token`).then((r) => r.ok).catch(() => false)) break; await sleep(500); }

  await roomInMinute();
  const group = {
    async refusals() {
      const { send, post } = visitor('127.0.0.2');
      const bad = await Promise.all([
        post('/api/submit', '{}', { origin: 'https://evil.example' }), post('/api/submit', '{}', { origin: 'null' }), post('/api/submit', '{}', { origin: 'not a url' }),
        send('POST', '/api/submit', '{}', { 'content-type': 'application/json' }),
        post('/api/verify/coinswitch', '{}', { origin: 'https://evil.example' }),
        post('/api/submit', '{}', { 'content-type': 'text/plain' }), send('GET', '/api/submit'), send('GET', '/api/verify/coinswitch'),
      ]);
      check('Cross-site, "null", malformed and missing Origin refused; wrong type and method refused', bad.map((r) => r.status).join() === '403,403,403,403,403,415,405,405', bad.map((r) => r.status));
      check('Refusals reveal no internals', !/node_modules|Error:|stack/i.test((await Promise.all(bad.map((r) => r.text()))).join()));
      const pre = await send('OPTIONS', '/api/submit', undefined, { origin: 'https://evil.example', 'access-control-request-method': 'POST' });
      check('CORS: no other site is allowed to read the API', !pre.headers.has('access-control-allow-origin') && !bad.slice(0, 1).some((r) => r.headers.has('access-control-allow-origin')));
      check('API answers: nosniff and locked-down policy', bad[0].headers.get('x-content-type-options') === 'nosniff' && /default-src 'none'/.test(bad[0].headers.get('content-security-policy') ?? ''));
    },
    async payloads() {
      const { post } = visitor('127.0.0.3');
      const big = await post('/api/submit', JSON.stringify({ x: 'a'.repeat(200_000) })).catch(() => ({ status: 413 })); // the server may hang up mid-upload
      const stream = await post('/api/submit', Array(40).fill('a'.repeat(1000)));
      const malformed = [await post('/api/submit', '{oops'), await post('/api/submit', '[]'), await post('/api/submit', { formId: '__proto__', values: {} })];
      check('Oversized payloads refused, with and without a declared length', big.status === 413 && stream.status === 413, [big.status, stream.status]);
      check('Malformed bodies refused', malformed.every((r) => r.status === 400), malformed.map((r) => r.status));
      const sixth = await post('/api/submit', {});
      const after = Number(sixth.headers.get('retry-after'));
      check('6th submission in a minute → 429 with Retry-After', sixth.status === 429 && after > 0 && after <= 60, [sixth.status, after]);
      check('Other visitors are not affected', (await visitor('127.0.0.4').post('/api/submit', {})).status === 400);
    },
    async verification() {
      const { post } = visitor('127.0.0.5');
      const v = []; for (let i = 0; i < 8; i++) v.push((await post('/api/verify/coinswitch', { ticket: i % 2 ? 'x' : `${'a'.repeat(32)}.${'b'.repeat(43)}` })).status);
      check('Repeated verification: forged tickets 404, then 429 after 6 a minute', v.join() === '404,404,404,404,404,404,429,429', v);
    },
    async bots() {
      const { post, token } = visitor('127.0.0.6');
      const [t1, t2] = await Promise.all([token(), token()]);
      const n = () => stored().filter((l) => l.includes('bots')).length;
      const c = (x) => ({ ...contact(x), message: `bots test message ${x}` });
      const noTok = await post('/api/submit', { formId: 'contact', values: c(0) });
      const hp = await (await post('/api/submit', { formId: 'contact', values: c(0), token: t1, website: 'http://spam' })).json();
      check('Bots: no token refused; filled honeypot stores nothing', noTok.status === 400 && hp.ok && n() === 0);
      const missing = await post('/api/submit', { formId: 'contact', values: { name: { $gt: '' }, email: "x' OR 1=1--" }, token: t1 });
      check('Missing fields, objects and injection text refused with field errors', missing.status === 422 && Object.keys((await missing.json()).errors).length >= 4);
      const d = await Promise.all([t1, t2].map((t) => post('/api/submit', { formId: 'contact', values: c(1), token: t })));
      const codes = d.map((r) => r.status);
      check('Same request twice at once → stored once', n() === 1 && codes.includes(200) && codes.every((x) => x === 200 || x === 409), [codes, n()]);
    },
    async reuse() {
      const { post, token } = visitor('127.0.0.7');
      const [t3, t4] = await Promise.all([token(), token()]);
      const once = await post('/api/submit', { formId: 'contact', values: contact(2), token: t3 });
      const reuse = await post('/api/submit', { formId: 'contact', values: contact(3), token: t3 });
      check('A used form token cannot be reused for another submission', once.status === 200 && reuse.status === 400 && (await reuse.json()).retry === true && !stored().some((l) => l.includes('t3@')), [once.status, reuse.status]);
      const claim = await (await post('/api/submit', { formId: 'coinswitch-claim', token: t4, values: { fullName: 'Test Trader', mobile: '9876543211', registeredMobile: '9876543211', accountId: 'CS10002', consent: true } })).json();
      check('CoinSwitch verification still works and returns no sheet data', claim.verification?.state === 'incomplete' && !/CS1000|98765/.test(JSON.stringify(claim)), claim);
    },
    async identifier() {
      // The same phone number from eight different addresses: blocked by the number, not the address.
      const codes = [];
      const toks = await Promise.all(Array.from({ length: 8 }, (_, i) => visitor(`127.0.1.${i + 1}`).token()));
      for (let i = 0; i < 8; i++) codes.push((await visitor(`127.0.1.${i + 1}`).post('/api/submit', { formId: 'coinswitch-claim', token: toks[i], values: { fullName: 'Test Trader', mobile: '9000000099', registeredMobile: '9000000099', accountId: `GUESS${i}`, consent: true } })).status);
      check('Guessing user IDs for one phone number from many addresses → 429 after 6', codes.join() === '200,200,200,200,200,200,429,429', codes);
    },
    async flood() {
      const { send } = visitor('127.0.0.8');
      const codes = await Promise.all(Array.from({ length: 330 }, () => send('GET', '/api/market').then((r) => r.status)));
      check('Flood on a read-only endpoint is cut off with 429', codes.filter((s) => s === 429).length === 30 && codes.filter((s) => s === 200).length === 300, codes.filter((s) => s === 429).length);
    },
  };
  await Promise.all(Object.values(group).map((g) => g()));
  check('Log: abuse recorded, no personal data or tokens', /"event":"rate_limited"/.test(out) && /"event":"honeypot"/.test(out) && /"event":"forbidden_origin"/.test(out) && !/example\.com|98765|90000000|Test User|GUESS/.test(out + L));
} finally {
  srv.kill();
  redis.close();
  rmSync(data, { recursive: true, force: true });
}
console.log(`${total - failed}/${total} passed`);
process.exit(failed ? 1 : 0);
