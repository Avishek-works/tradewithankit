/**
 * After `npm run build`: serves .vercel/output with the headers from its config.json (as Vercel does), opens every page in
 * Chrome and fails on any Content-Security-Policy violation. Also scans the browser files for secrets.
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const root = '.vercel/output/static';
const { routes } = JSON.parse(readFileSync('.vercel/output/config.json', 'utf8'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml' };
const video = { configured: true, liveChecked: true, live: false, liveVideo: null, latest: { id: 'dQw4w9WgXcQ', title: 'Test video', published: null } };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const headers = {};
  for (const r of routes) {
    if (r.handle === 'filesystem') break;
    if (r.headers && r.continue && new RegExp(r.src).test(p)) Object.assign(headers, r.headers);
  }
  delete headers['strict-transport-security'];
  headers['content-security-policy'] = headers['content-security-policy']?.replace('; upgrade-insecure-requests', ''); // plain http here
  if (headers['content-security-policy'] === undefined) delete headers['content-security-policy'];
  if (p === '/api/live-status') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(video));
  const f = [p, `${p}.html`, `${p}/index.html`, '/index.html'].slice(0, p === '/' ? 4 : 3).map((x) => path.join(root, x)).find((x) => existsSync(x) && path.extname(x));
  if (!f) return res.writeHead(404, headers).end();
  res.writeHead(200, { ...headers, 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f));
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${ok ? '' : extra}`); };

const h = (await fetch(base)).headers;
for (const k of ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy']) check(`Header ${k}`, h.has(k));
check('CSP: scripts need a hash or our own files', !/script-src[^;]*'unsafe-(inline|eval)'/.test(h.get('content-security-policy')));

const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: exe });
const pages = readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('.html')).map((f) => `/${f.replaceAll('\\', '/').replace(/(\/?index)?\.html$/, '')}`);
await Promise.all(pages.map(async (p) => {
  const page = await browser.newPage();
  const bad = [];
  page.on('console', (m) => /Content Security Policy|violates/i.test(m.text()) && bad.push(m.text().slice(0, 200)));
  await page.goto(base + p, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  if (p === '/') {
    await page.locator('#live').scrollIntoViewIfNeeded();
    await page.locator('[data-play]').click();
    await page.waitForTimeout(1500);
    check('Home: video embed allowed', (await page.locator('#live iframe').count()) === 1);
  }
  check(`${p}: scripts run, no CSP violation`, bad.length === 0 && (await page.evaluate(() => document.documentElement.classList.contains('js'))), bad.join(' | '));
  await page.close();
}));
const evil = await browser.newPage();
await evil.goto(base, { waitUntil: 'load' });
check('CSP: an injected inline script does not run', !(await evil.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.pwned=1'; document.body.append(s); return window.pwned; })));
await browser.close();
server.close();

const SECRET = /-----BEGIN|AIza[\w-]{30}|\b\d{8,10}:AA[\w-]{30}|FORM_SECRET|SERVICE_ACCOUNT|BOT_TOKEN|REDIS_REST|KV_REST|WEBHOOK_(URL|SECRET)|TWELVEDATA|YOUTUBE_API_KEY|TURNSTILE_SECRET|DEMO-NOT-A-REAL|CS1000\d/;
const leaks = readdirSync(root, { recursive: true }).map(String).filter((f) => /\.(js|html|css|json|webmanifest|map)$/.test(f)).filter((f) => SECRET.test(readFileSync(path.join(root, f), 'utf8')));
check('Browser files: no keys, secret names or sheet rows', leaks.length === 0, leaks.join());
check('Browser files: no source maps', !readdirSync(root, { recursive: true }).some((f) => String(f).endsWith('.map')));
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
