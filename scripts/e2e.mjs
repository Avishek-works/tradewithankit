/**
 * End-to-end checks for Trade with Ankit: conversion flows (claim forms incl. COINSWITCH),
 * server-confirmed success, storage, error states, homepage structure (Gold & Crypto first),
 * navigation, brand-page flows and links, About page, offers page.
 * Run against a live dev server (file storage driver): node scripts/e2e.mjs [baseUrl]
 */
import { chromium } from 'playwright-core';
import { existsSync, readFileSync } from 'node:fs';

const base = (process.argv[2] || 'http://localhost:4321').replace(/\/$/, '');
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: exe });
const newPage = (o = {}) => browser.newPage({ reducedMotion: 'reduce', ...o });
const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${extra}`); };
const stored = (form, ref) => { try { return readFileSync(`.data/submissions/${form}.jsonl`, 'utf8').split('\n').filter(Boolean).map(JSON.parse).find((r) => r.reference === ref); } catch { return null; } };

/* 1. Claim forms: empty submit → errors; valid → server-confirmed success + stored */
for (const t of [
  { slug: 'coinswitch', form: 'coinswitch-claim', prefix: 'TWA-CSW-', fill: async (f) => { await f.locator('[name=fullName]').fill('Test Trader'); await f.locator('[name=mobile]').fill('98765 43210'); await f.locator('[data-copy-from]').check(); await f.locator('[name=consent]').check(); } },
  { slug: 'ind', form: 'ind-claim', prefix: 'TWA-IND-', fill: async (f) => { await f.locator('[name=fullName]').fill('Test Trader'); await f.locator('[name=mobile]').fill('9876543210'); await f.locator('[data-copy-from]').check(); await f.locator('[name=accountId]').fill('IND-123456'); await f.locator('[name=consent]').check(); } },
]) {
  const page = await newPage({ viewport: { width: 393, height: 852 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${base}/partners/${t.slug}#claim`, { waitUntil: 'networkidle' });
  const form = page.locator(`form[data-form="${t.form}"]`);
  await form.locator('button[type=submit]').click();
  await page.waitForTimeout(300);
  const invalid = await form.locator('[aria-invalid="true"]').count();
  check(`${t.slug}: empty submit shows field errors`, invalid >= 3, `(${invalid})`);
  check(`${t.slug}: no success on invalid`, !(await page.locator('[data-success-modal][open]').count()));
  await form.locator('[name=mobile]').fill('12345');
  await form.locator('[name=mobile]').blur();
  check(`${t.slug}: invalid mobile message`, /10-digit/.test((await form.locator('[data-error-for=mobile]').textContent()) ?? ''));
  await t.fill(form);
  let posts = 0; page.on('request', (r) => r.url().endsWith('/api/submit') && posts++);
  await form.locator('button[type=submit]').click();
  await form.locator('button[type=submit]').click({ force: true, timeout: 500 }).catch(() => {});
  await page.waitForSelector('[data-success-modal][open]', { timeout: 10000 });
  const ref = ((await page.locator('[data-success-ref-value]').textContent()) ?? '').trim();
  check(`${t.slug}: success only after server confirmation`, ref.startsWith(t.prefix), ref);
  check(`${t.slug}: double click sends one request`, posts === 1, `(${posts})`);
  const rec = stored(t.form, ref);
  check(`${t.slug}: stored server-side, tagged with site + partner`, rec?.site === 'tradewithankit' && rec?.partner === t.slug && rec?.values?.mobile === '9876543210', JSON.stringify(rec?.values ?? null));
  check(`${t.slug}: no page errors`, errs.length === 0, errs.join(';'));
  await page.close();
}

/* 2. SHARK — recovery phrase blocked, then valid claim */
{
  const page = await newPage();
  await page.goto(`${base}/partners/shark-exchange#claim`, { waitUntil: 'networkidle' });
  const f = page.locator('form[data-form="shark-claim"]');
  await f.locator('[name=fullName]').fill('Test Trader');
  await f.locator('[name=mobile]').fill('9876543210');
  await f.locator('[name=email]').fill('test@example.com');
  await f.locator('[name=accountId]').fill('UID778899');
  await f.locator('[name=firstTrade]').check();
  await f.locator('[name=consent]').check();
  await f.locator('[name=txRef]').fill('abandon ability able about above absent absorb abstract absurd abuse access accident');
  await f.locator('button[type=submit]').click();
  await page.waitForTimeout(400);
  check('SHARK: recovery phrase blocked', /recovery phrase/i.test((await f.locator('[data-error-for=txRef]').textContent()) ?? ''));
  await f.locator('[name=txRef]').fill('ORD-2026-001');
  await f.locator('button[type=submit]').click();
  await page.waitForSelector('[data-success-modal][open]', { timeout: 10000 });
  check('SHARK: valid claim succeeds', /^TWA-SHK-/.test(((await page.locator('[data-success-ref-value]').textContent()) ?? '').trim()));
  await page.close();
}

/* 3. API hardening */
{
  const ctx = await browser.newContext();
  const r1 = await ctx.request.post(`${base}/api/submit`, { data: { formId: 'coinswitch-claim', values: {} }, headers: { origin: base } });
  check('API: rejects submission without valid token', r1.status() === 400, `(${r1.status()})`);
  const r2 = await ctx.request.post(`${base}/api/submit`, { data: { formId: 'contact', values: {} }, headers: { origin: 'https://evil.example' } });
  check('API: rejects cross-origin POST', r2.status() === 403, `(${r2.status()})`);
  await ctx.close();
}

/* 4. Failed submission → honest error, never a success message */
for (const [path, formId, fill] of [
  ['/contact', 'contact', async (f) => { await f.locator('[name=name]').fill('Test User'); await f.locator('[name=email]').fill('test@example.com'); await f.locator('[name=topic]').selectOption('offers'); await f.locator('[name=message]').fill('Hello, testing the error state.'); await f.locator('[name=consent]').check(); }],
  ['/partners/coinswitch', 'coinswitch-claim', async (f) => { await f.locator('[name=fullName]').fill('Test Trader'); await f.locator('[name=mobile]').fill('9876543210'); await f.locator('[name=registeredMobile]').fill('9876543210'); await f.locator('[name=consent]').check(); }],
]) {
  const page = await newPage();
  await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
  await page.route('**/api/submit', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false,"error":"storage","message":"We couldn’t save your request just now."}' }));
  const f = page.locator(`form[data-form="${formId}"]`);
  await fill(f);
  await f.locator('button[type=submit]').click();
  await page.waitForTimeout(3500);
  const status = await f.locator('[data-form-status]').textContent();
  check(`${formId}: server failure shows error, no success`, !(await page.locator('[data-success-modal][open]').count()) && /couldn/i.test(status ?? ''), status);
  await page.unroute('**/api/submit');
  await page.route('**/api/submit', (route) => route.abort());
  await f.locator('button[type=submit]').click();
  await page.waitForTimeout(3500);
  check(`${formId}: network failure handled gracefully`, !(await page.locator('[data-success-modal][open]').count()) && /reach our server/i.test((await f.locator('[data-form-status]').textContent()) ?? ''));
  await page.close();
}

/* 5. Homepage structure & navigation (mobile) */
{
  const page = await newPage({ viewport: { width: 393, height: 852 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  const order = await page.evaluate(() => ['gold-crypto', 'indian-markets', 'live', 'offers', 'channels'].map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? -1));
  check('Home: section order Gold&Crypto → Indian → Live → Offers → Channels', order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), order.join(','));
  const gcTop = await page.evaluate(() => document.getElementById('gold-crypto').getBoundingClientRect().top);
  check('Home: Gold & Crypto starts within the first mobile screen', gcTop < 852, String(Math.round(gcTop)));
  const gc = await page.locator('#gold-crypto .bcard__btn').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  check('Home: Gold & Crypto = ELEFIN, SHARK EXCHANGE, COINSWITCH', gc.join() === '/partners/elefin,/partners/shark-exchange,/partners/coinswitch', gc.join());
  check('Home: every Gold & Crypto card shows "Avail offer" without hover', (await page.locator('#gold-crypto .bcard__btn:visible').count()) === 3);
  const im = await page.locator('#indian-markets a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  check('Home: Indian Markets = LEMONN, IND Money (compact)', im.join() === '/partners/lemonn,/partners/ind', im.join());
  const sizes = await page.evaluate(() => [document.querySelector('#gold-crypto .bcard').offsetHeight, document.querySelector('#indian-markets .im__row').offsetHeight]);
  check('Home: Indian Markets less prominent than Gold & Crypto', sizes[1] < sizes[0] / 2, sizes.join(' vs '));
  check('Home: exactly one featured offer', (await page.locator('#offers [data-campaign]:not([hidden])').count()) === 1);
  const tagText = ((await page.locator('#live [data-state-tag]').textContent()) ?? '').trim();
  check('Home: Live Now never claims “live” without the API (shows schedule or latest video)', !/live now/i.test(tagText) && (await page.locator('#live iframe').count()) === 0, tagText);
  check('Home: published schedule shown (Mon–Fri 7–10 PM IST)', /Monday to Friday, 7 PM – 10 PM IST/.test(await page.locator('#live').innerText()) && /Mon–Fri · 7–10 PM IST/.test(await page.locator('.hero').innerText()));
  check('Home: hero positioning', /Gold & Crypto Live Trading/.test(await page.locator('h1').innerText()) && /Understand the market\. Follow the levels\. Learn the reasoning\./.test(await page.locator('.hero').innerText()));
  const hrefs = await page.locator('a[href]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  for (const [label, url] of [['YouTube', 'https://www.youtube.com/@TradingwithAnkitYT'], ['Telegram channel', 'https://t.me/tradewankit'], ['Telegram community', 'https://t.me/addlist/P5KUfoiTKA44MDI9'], ['Instagram', 'https://www.instagram.com/ankit_jain__aj/']])
    check(`Home: ${label} link configured`, hrefs.some((h) => h?.startsWith(url)));
  check('Footer: SEBI / educational disclaimer visible', /not a SEBI-registered investment adviser/.test(await page.locator('footer').innerText()));
  check('Home: community heading + Telegram link', /Trade together\. Grow together\./.test(await page.locator('.community h2').innerText()) && /t\.me\//.test((await page.locator('.community .btn').getAttribute('href')) ?? ''));
  check('Home: support hours shown', /Monday – Friday, 9 AM – 9 PM IST/.test(await page.locator('#channels').innerText()));
  check('Home: no floating WhatsApp button', (await page.locator('.wa-fab, [data-wa-fab]').count()) === 0);
  check('Home: no demo/sample prices', !/demo/i.test(await page.locator('[data-ticker]').innerText()));
  await page.waitForTimeout(2500);
  const btc = (await page.locator('[data-quote="btc"] [data-price]').first().textContent()) ?? '';
  check('Ticker: BTC shows a real price', /\$\d/.test(btc), btc);
  const gold = await page.locator('[data-quote="xauusd"]').first().evaluate((n) => ({ hidden: n.hidden, price: n.querySelector('[data-price]').textContent, note: n.querySelector('[data-note]').textContent }));
  check('Ticker: GOLD shows a real price or an honest "Unavailable"', !gold.hidden && (/\$\d/.test(gold.price) || (gold.price === '—' && /unavailable/i.test(gold.note))), JSON.stringify(gold));
  const clock = ((await page.locator('[data-clock-time]').textContent()) ?? '').trim();
  check('Header: live IST clock', /^\d\d:\d\d [AP]M$/.test(clock), clock);
  const bar = page.locator('[data-bottom-cta-link]');
  check('Bottom bar: "Avail offers", muted gold', /avail offers/i.test((await bar.textContent()) ?? '') && (await page.locator('[data-bottom-cta]').evaluate((e) => getComputedStyle(e).backgroundColor)) === 'rgb(203, 180, 119)');
  await bar.click();
  await page.waitForTimeout(500);
  check('Bottom bar: scrolls to Gold & Crypto', Math.abs(await page.evaluate(() => document.getElementById('gold-crypto').getBoundingClientRect().top)) < 120);
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('.site-header .hcta').click();
  await page.waitForTimeout(500);
  check('Header "Avail offers": scrolls to Gold & Crypto', Math.abs(await page.evaluate(() => document.getElementById('gold-crypto').getBoundingClientRect().top)) < 120);
  await page.locator('[data-drawer-open]').click();
  const nav = (await page.locator('[data-drawer] .drawer__link').allTextContents()).map((t) => t.trim());
  check('Mobile nav: Home · Offers & Giveaways · Gold & Crypto · Indian Markets · About · Contact', nav.join('|') === 'Home|Offers & Giveaways|Gold & Crypto|Indian Markets|About|Contact', nav.join('|'));
  await page.locator('[data-drawer] [data-menu-toggle]').first().click();
  await page.waitForTimeout(400);
  const dl = await page.locator('[data-drawer] #dmenu-gold-crypto a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  check('Mobile nav: Gold & Crypto expands to 3 brands', dl.join() === '/partners/elefin,/partners/shark-exchange,/partners/coinswitch', dl.join());
  await page.locator('[data-drawer] #dmenu-gold-crypto a').nth(2).click();
  await page.waitForURL('**/partners/coinswitch');
  check('Mobile nav: tapping COINSWITCH opens its page', /\/partners\/coinswitch$/.test(page.url()));
  check('Home: no page errors', errs.length === 0, errs.join(';'));
  await page.goto(`${base}/?offers=empty`, { waitUntil: 'networkidle' });
  check('Home: offers empty state', (await page.locator('#offers [data-empty]').isVisible()) && (await page.locator('#offers [data-campaign]:not([hidden])').count()) === 0);
  await page.close();
}

/* 6. Desktop nav dropdowns */
{
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.locator('.nav [data-menu-toggle]').first().click();
  const items = await page.locator('#menu-gold-crypto a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  check('Desktop nav: Gold & Crypto dropdown → 3 brands', items.length === 3, items.join());
  await page.mouse.click(700, 600);
  check('Desktop nav: outside click closes dropdown', await page.locator('#menu-gold-crypto').isHidden());
  await page.locator('.nav [data-menu-toggle]').nth(1).click();
  await page.locator('#menu-indian-markets a[href="/partners/lemonn"]').click();
  await page.waitForURL('**/partners/lemonn');
  check('Desktop nav: Indian Markets → LEMONN', true);
  await page.close();
}

/* 7. Brand pages: steps, links, poster layout, FAQ, disclosures, bottom bar */
const BRANDS = {
  elefin: { steps: 3, account: /partners\.elefin\.com/, extra: [['Claim on Telegram', /t\.me\/MBLGoldBot/]], text: [/Minimum deposit 50\$/, /deposit alone may not qualify/] },
  'shark-exchange': { steps: 3, account: /sharkexchange\.in/, form: 'shark-claim', text: [/Complete your first trade/i] },
  coinswitch: { steps: 3, account: null, extra: [['Join Telegram', /t\.me\/addlist\//]], form: 'coinswitch-claim', text: [/Claim your benefits/, /Join the community/] },
  lemonn: { steps: 3, account: /lemonn\.co\.in/, extra: [['Join the VIP Club', /mbl-trading-club\.vercel\.app/], ['Pro Intraday Course', /mbl-trading-course\.vercel\.app/]], text: [/Join VIP Trading Club/i, /Get Pro Intraday Course/i] },
  ind: { steps: 3, account: /indmoney\.onelink\.me/, extra: [['Join Telegram', /t\.me\/addlist\//]], form: 'ind-claim', text: [/Claim your benefits/, /Join the community/, /free MBL Telegram community/] },
};
for (const [slug, b] of Object.entries(BRANDS)) {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${base}/partners/${slug}`, { waitUntil: 'networkidle' });
  check(`${slug}: ${b.steps} steps`, (await page.locator('.steps__list > li').count()) === b.steps);
  const acc = page.locator('.phero .btn--primary').first();
  const href = await acc.getAttribute('href');
  if (b.account) check(`${slug}: account link is the configured URL (new tab, sponsored)`, b.account.test(href ?? '') && (await acc.getAttribute('target')) === '_blank' && /sponsored/.test((await acc.getAttribute('rel')) ?? ''), href);
  else check(`${slug}: account link pending (not invented) → shows notice`, !href && (await acc.getAttribute('data-pending')) !== null);
  for (const [label, re] of b.extra ?? []) {
    const h = await page.locator('main a', { hasText: label }).first().getAttribute('href');
    check(`${slug}: "${label}" → configured link`, re.test(h ?? ''), h);
  }
  const body = await page.locator('main').innerText();
  for (const re of b.text) check(`${slug}: copy ${re}`, re.test(body));
  if (b.form) check(`${slug}: claim form present`, (await page.locator(`form[data-form="${b.form}"]`).count()) === 1);
  const lay = await page.locator('#offer').evaluate((e) => { const a = e.querySelector('.offer__poster').getBoundingClientRect(), c = e.querySelector('.offer__copy').getBoundingClientRect(); return { left: a.left < c.left, w: Math.round(a.width) }; });
  check(`${slug}: campaign poster LEFT of offer details (desktop)`, lay.left && lay.w > 300, JSON.stringify(lay));
  const img = page.locator('#offer .poster img');
  check(`${slug}: poster slot shows the labelled placeholder file`, (await img.count()) === 1 && /-poster-placeholder\.svg$/.test((await img.getAttribute('src')) ?? '') && /placeholder/i.test((await img.getAttribute('alt')) ?? ''));
  check(`${slug}: SEBI disclaimer in disclosures`, /not a SEBI-registered investment adviser/.test(await page.locator('#disclosures').textContent()));
  check(`${slug}: FAQ collapsed initially`, (await page.locator('.faq__item[open]').count()) === 0 && (await page.locator('.faq__item').count()) >= 5);
  await page.locator('.faq__q').first().click();
  await page.locator('.faq__q').nth(1).click();
  check(`${slug}: FAQ opens one item at a time`, (await page.locator('.faq__item[open]').count()) === 1);
  check(`${slug}: risk + affiliate disclosure visible`, (await page.locator('#disclosures').isVisible()) && /affiliate/i.test(await page.locator('#disclosures').innerText()));
  check(`${slug}: bottom bar is the account action`, new RegExp(`open .* account`, 'i').test((await page.locator('.bottom-cta__btn').textContent()) ?? ''));
  check(`${slug}: no page errors`, errs.length === 0, errs.join(';'));
  await page.close();
}

/* 8. Pending link shows a notice instead of navigating */
{
  const page = await newPage();
  await page.goto(`${base}/partners/coinswitch`, { waitUntil: 'networkidle' });
  await page.locator('.phero .btn--primary').first().click();
  await page.waitForTimeout(300);
  check('Pending link: toast notice, stays on page', (await page.locator('.toast').count()) === 1 && /\/partners\/coinswitch$/.test(page.url()));
  await page.close();
}

/* 9. About + Offers pages */
{
  const page = await newPage({ viewport: { width: 393, height: 852 } });
  await page.goto(`${base}/about`, { waitUntil: 'networkidle' });
  check('About: founder heading', /The person behind/.test(await page.locator('h1').innerText()));
  check('About: journey timeline (3 chapters)', (await page.locator('.tl__item').count()) === 3);
  check('About: unsupplied facts shown as TBC placeholders', (await page.locator('.tbc').count()) >= 3);
  const about = await page.locator('main').innerText();
  check('About: confirmed positioning, markets, focus and schedule', /Gold & Crypto Live Trading in Hindi\./.test(about) && /Gold \(XAUUSD\)/.test(about) && /Trading psychology/.test(about) && /7 PM – 10 PM IST/.test(about));
  check('About: no invented credentials (years / win rate / subscribers / awards)', !/\d+\+? years|win rate|subscribers|award|certified/i.test(about), '');
  check('About: community CTA to Telegram', /t\.me\/addlist\//.test((await page.locator('.acomm .btn', { hasText: 'Telegram' }).getAttribute('href')) ?? ''));
  await page.goto(`${base}/offers`, { waitUntil: 'networkidle' });
  check('Offers: current offers listed', (await page.locator('[data-group="live"] [data-campaign]').count()) >= 1);
  await page.locator('.hl__media').first().click();
  check('Offers: media modal opens', (await page.locator('[data-media-modal][open]').count()) === 1);
  await page.keyboard.press('Escape');
  await page.goto(`${base}/offers?offers=empty`, { waitUntil: 'networkidle' });
  check('Offers: empty state', await page.locator('[data-group-empty]').isVisible());
  await page.close();
}

/* 10. No email address anywhere (client instruction) — raw HTML of every page */
{
  const ctx = await browser.newContext();
  const routes = ['/', '/offers', '/about', '/contact', '/partners/elefin', '/partners/shark-exchange', '/partners/coinswitch', '/partners/lemonn', '/partners/ind', '/privacy-policy', '/terms-and-conditions', '/disclosures', '/404'];
  const found = [];
  for (const r of routes) {
    const html = await (await ctx.request.get(`${base}${r}`)).text();
    const hits = [...html.matchAll(/mailto:|[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/g)].map((m) => m[0]);
    if (hits.length) found.push(`${r}: ${[...new Set(hits)].join(', ')}`);
  }
  check('No email address or mailto link on any page', found.length === 0, found.join(' | '));
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
