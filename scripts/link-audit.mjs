/**
 * Lists every link and button on the site, on desktop and mobile, and checks it against the client's official URLs.
 *   npm run links -- [baseUrl] [--md=file.md]
 * `EXPECT` is written out here on purpose (not imported from links.ts), so a wrong edit there is caught.
 */
import { chromium } from 'playwright-core';
import { existsSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) || 'http://localhost:4321').replace(/\/$/, '');
const md = args.find((a) => a.startsWith('--md='))?.slice(5);
const YT = 'https://www.youtube.com/@MarketBreakoutLive', WA = 'https://wa.me/917620843618', TG = 'https://t.me/addlist/P5KUfoiTKA44MDI9', CH = 'https://t.me/marketbreakoutlive', IG = 'https://www.instagram.com/ankit_jain__aj/';
const ACCOUNT = {
  lemonn: 'https://lemonn.co.in/affiliate-deeplink?data=um2yb4', ind: 'https://indmoney.onelink.me/RmHC/8hntpyma', elefin: 'https://partners.elefin.com/go/mbl',
  'shark-exchange': 'https://sharkexchange.in/referral?code=MBL', upstox: 'https://infperf.onelink.me/1W2f/98nws57q', coinswitch: null,
};
/** What a control should open, judged by its wording and page, never by its current link. undefined = internal. */
function expected(page, label) {
  const slug = page.split('/partners/')[1];
  if (/open .*account|open account/i.test(label) && slug) return ACCOUNT[slug];
  if (/VIP Trading Club/i.test(label)) return 'https://mbl-trading-club.vercel.app/';
  if (/Pro Intraday Course/i.test(label)) return 'https://mbl-trading-course.vercel.app/';
  if (/MBLGoldBot/i.test(label)) return 'https://t.me/MBLGoldBot';
  if (/whatsapp|^chat now/i.test(label)) return WA;
  if (/instagram/i.test(label)) return IG;
  if (/youtube|^LIVE\b|watch live|^watch\b/i.test(label)) return YT;
  if (/telegram channel|^telegram$/i.test(label)) return CH;
  if (/telegram|community/i.test(label)) return TG;
  return undefined;
}
const PAGES = ['/', '/offers', '/about', '/contact', '/partners/upstox', '/partners/lemonn', '/partners/ind', '/partners/coinswitch', '/partners/elefin', '/partners/shark-exchange', '/privacy-policy', '/terms-and-conditions', '/disclosures', '/404'];
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: exe });
const rows = new Map(), internal = new Map();

const jobs = PAGES.flatMap((path) => [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]].map(([device, viewport]) => async () => {
  const page = await browser.newPage({ viewport });
  await page.goto(base + path, { waitUntil: 'domcontentloaded' });
  const found = await page.evaluate(() => [...document.querySelectorAll('a[href], [data-pending]')].map((e) => {
    const way = e.closest('.way')?.querySelector('.way__name')?.textContent;
    const text = (e.getAttribute('aria-label') || e.textContent).replace(/\(opens in a new tab\)/g, '').replace(/\s+/g, ' ').trim();
    const area = e.closest('dialog.drawer') ? 'Mobile menu' : e.closest('header') ? 'Header' : e.closest('footer') ? 'Footer' : e.closest('.bottom-cta') ? 'Fixed bar' : e.closest('dialog') ? 'Pop-up' : e.closest('.offer__poster') ? 'Poster button' : e.closest('section')?.getAttribute('aria-labelledby')?.replace(/-title$/, '') ?? 'Page';
    return { label: way ? `${way.trim()}: ${text}` : text, area, href: e.getAttribute('href'), target: e.target, rel: e.rel ?? '' };
  }));
  for (const f of found) {
    const outside = /^(https?:|mailto:|tel:)/.test(f.href ?? '') || f.href === null;
    if (!outside) { internal.set(`${path}|${f.href}`, { from: path, href: f.href }); continue; }
    const want = expected(path, f.label.replace(/^(.*?): (Join|Follow|Watch|Chat now)$/, '$1'));
    const problems = [];
    if (want === undefined) problems.push('no rule for this link');
    else if (want === null) problems.push('MISSING');
    else if (f.href !== want) problems.push(`should be ${want}`);
    if (f.href && !(f.target === '_blank' && /noopener/.test(f.rel))) problems.push('must open in a new tab');
    const k = `${path}|${f.area}|${f.label}`;
    const row = rows.get(k) ?? { page: path, area: f.area, cta: f.label, want, got: f.href, problems, devices: new Set() };
    row.devices.add(device); rows.set(k, row);
  }
  await page.close();
}));
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) await jobs.pop()(); }));

/* Internal links: the page must exist, and so must the section after "#". */
const bad = [], ids = new Map();
for (const p of new Set([...internal.values()].map((l) => new URL(l.href, base + l.from).pathname))) {
  const page = await browser.newPage();
  const r = await page.goto(base + p, { waitUntil: 'commit' });
  await page.waitForLoadState('domcontentloaded');
  ids.set(p, { ok: r.ok(), ids: new Set(await page.evaluate(() => [...document.querySelectorAll('[id]')].map((e) => e.id))) });
  await page.close();
}
for (const l of internal.values()) {
  const u = new URL(l.href, base + l.from), t = ids.get(u.pathname);
  if ((!t.ok && l.from !== '/404') || (u.hash && !t.ids.has(u.hash.slice(1)))) bad.push(`${l.from} → ${l.href}`);
}
await browser.close();

const list = [...rows.values()].sort((a, b) => PAGES.indexOf(a.page) - PAGES.indexOf(b.page));
const status = (r) => (!r.problems.length ? 'Pass' : r.problems.includes('MISSING') ? 'URL needed from client' : `FAIL: ${r.problems.join(', ')}`);
const fails = list.filter((r) => status(r).startsWith('FAIL'));
if (md) writeFileSync(md, `| Page | Where | CTA | Expected URL | Actual URL | Mapping |\n|---|---|---|---|---|---|\n${list.map((r) => `| ${r.page} | ${r.area} | ${r.cta.replace(/\|/g, '/')} | ${r.want ?? '—'} | ${r.got ?? 'none (shows “coming soon”)'} | ${status(r)} |`).join('\n')}\n`);
console.log(`${list.length} external buttons/links on ${PAGES.length} pages × 2 screen sizes: ${list.filter((r) => !r.problems.length).length} pass, ${fails.length} fail, ${list.length - fails.length - list.filter((r) => !r.problems.length).length} waiting for a URL`);
fails.forEach((r) => console.log('FAIL', r.page, r.area, r.cta, r.got, r.problems.join()));
console.log(`${internal.size} internal links, ${bad.length} broken`);
bad.forEach((b) => console.log('BROKEN', b));
process.exit(fails.length || bad.length ? 1 : 0);
