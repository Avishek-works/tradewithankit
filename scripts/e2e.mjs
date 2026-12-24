/**
 * End-to-end checks for Trade with Ankit: conversion flows (claim forms incl. CoinSwitch),
 * server-confirmed success, storage, error states, homepage structure (Gold & Crypto first),
 * navigation, brand-page flows and links, About page, offers page.
 * Run against a live dev server (file storage driver) started in verification DEMO mode:
 *   VERIFY_SHEET_SOURCE=demo VERIFY_TELEGRAM=demo SUBMIT_LIMIT_PER_HOUR=500 npm run dev   then   node scripts/e2e.mjs [baseUrl]
 *   (the suite makes ~25 real submissions; the default 20/hour per-IP limit would block reruns)
 */
import { chromium } from 'playwright-core';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isLiveNow } from '../src/lib/campaigns.ts';

const base = (process.argv[2] || 'http://localhost:4321').replace(/\/$/, '');
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: exe });
const newPage = (o = {}) => browser.newPage({ reducedMotion: 'reduce', ...o });
const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${extra}`); };
/** Server allows 5 submissions/min per IP: pace real submits so the suite never trips it. */
const submits = [];
const pace = async () => {
  if (process.env.E2E_NO_PACE) return; // the server was started with a raised SUBMIT_LIMIT_PER_MINUTE
  const now = Date.now();
  const recent = submits.filter((t) => now - t < 61_000);
  if (recent.length >= 4) await new Promise((r) => setTimeout(r, 61_000 - (now - recent[0])));
  submits.push(Date.now());
};
/** Where the server under test writes (its SUBMISSIONS_DIR / VERIFY_DIR parent). Use a temp folder to keep test data out of .data/. */
const DATA = process.env.E2E_DATA_DIR || '.data';
const stored = (form, ref) => { try { return readFileSync(`${DATA}/submissions/${form}.jsonl`, 'utf8').split('\n').filter(Boolean).map(JSON.parse).find((r) => r.reference === ref); } catch { return null; } };

/**
 * The blocks below don't depend on each other. E2E_PART=2/4 runs every 4th block starting at the 2nd, so four
 * processes can share the work: npm run e2e:parallel. Without it, everything runs.
 */
const [part, parts] = (process.env.E2E_PART || '1/1').split('/').map(Number);
const run = (block) => (block - 1) % parts === part - 1;

/* 1. Claim forms: empty submit → errors; valid → server-confirmed success + stored */
if (run(1)) for (const t of [
  { slug: 'upstox', form: 'upstox-claim', prefix: 'TWA-UPX-', fill: async (f) => { await f.locator('[name=fullName]').fill('Test Trader'); await f.locator('[name=mobile]').fill('9876543210'); await f.locator('[data-copy-from]').check(); await f.locator('[name=accountId]').fill('UP-123456'); await f.locator('[name=consent]').check(); } },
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
  const mob = form.locator('[name=mobile]');
  const mobErr = async () => ((await form.locator('[data-error-for=mobile]').textContent()) ?? '').trim();
  await mob.fill('12345');
  await mob.blur();
  check(`${t.slug}: short mobile → "exactly 10 digits"`, /exactly 10 digits/.test(await mobErr()), await mobErr());
  check(`${t.slug}: mobile maxlength=10, numeric keypad`, (await mob.getAttribute('maxlength')) === '10' && (await mob.getAttribute('inputmode')) === 'numeric');
  await mob.fill('');
  await mob.pressSequentially('98a7b6-5');
  check(`${t.slug}: typed letters/symbols refused`, (await mob.inputValue()) === '98765', await mob.inputValue());
  await mob.press('x');
  check(`${t.slug}: refused key shows inline "numbers only" message`, (await mob.inputValue()) === '98765' && /only numbers/i.test(await mobErr()), `${await mob.inputValue()} · ${await mobErr()}`);
  await mob.fill('');
  await mob.evaluate((el) => { const dt = new DataTransfer(); dt.setData('text/plain', '+91 98765 43210'); el.focus(); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
  check(`${t.slug}: pasted +91 / spaces cleaned to 10 digits`, (await mob.inputValue()) === '9876543210' && /only numbers/i.test(await mobErr()), await mob.inputValue());
  await mob.fill('98765432109');
  check(`${t.slug}: never more than 10 digits`, (await mob.inputValue()).length === 10, await mob.inputValue());
  await mob.fill('1234567890');
  await mob.blur();
  check(`${t.slug}: invalid Indian mobile prefix rejected`, /starts with 6, 7, 8 or 9/.test(await mobErr()), await mobErr());
  await form.locator('[name=fullName]').fill('   Test    Trader  ');
  await form.locator('[name=fullName]').blur();
  check(`${t.slug}: whitespace trimmed on blur`, (await form.locator('[name=fullName]').inputValue()) === 'Test Trader');
  await t.fill(form);
  let posts = 0; page.on('request', (r) => r.url().endsWith('/api/submit') && posts++);
  await pace();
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

/* 1b. CoinSwitch automated verification — every outcome, using the DEMO sheet + DEMO Telegram
 *     (dev server started with VERIFY_SHEET_SOURCE=demo VERIFY_TELEGRAM=demo; see README). */
if (run(2)) {
  const RECORDS = `${DATA}/verification/records.json`;
  const readRecords = () => { try { return JSON.parse(readFileSync(RECORDS, 'utf8')); } catch { return {}; } };
  const findRec = (mobile, id) => Object.values(readRecords()).find((r) => r.identifiers?.registeredMobile === mobile && r.identifiers?.accountId === id);
  const suffix = String(Date.now()).slice(-6);
  const verifyOnce = async (mobile, id, { fresh = true } = {}) => {
    const page = await newPage({ viewport: { width: 393, height: 852 } });
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(`${base}/partners/coinswitch#claim`, { waitUntil: 'networkidle' });
    if (fresh) { await page.evaluate(() => localStorage.removeItem('twa-csw-verify')); await page.reload({ waitUntil: 'networkidle' }); }
    const f = page.locator('form[data-form="coinswitch-claim"]');
    await f.locator('[name=fullName]').fill('Test Trader');
    await f.locator('[name=mobile]').fill(mobile);
    await f.locator('[data-copy-from]').check();
    await f.locator('[name=accountId]').fill(id);
    await f.locator('[name=consent]').check();
    await pace();
    await f.locator('button[type=submit]').click();
    await page.waitForSelector('[data-verify-panel]:not([hidden])[data-state]:not([data-state="loading"])', { timeout: 15000 });
    return { page, errs, panel: page.locator('[data-verify-panel]') };
  };

  // Case A — TRUE → verification successful + personal one-time invite
  {
    const { page, errs, panel } = await verifyOnce('9876543210', 'CS10001');
    const text = await panel.innerText();
    check('Verify A: state verified', (await panel.getAttribute('data-state')) === 'verified');
    check('Verify A: success screen copy', ['Verification successful', 'Campaign steps completed', 'VIP access unlocked'].every((s) => text.includes(s)), text.replace(/\s+/g, ' ').slice(0, 160));
    const vip = panel.locator('a', { hasText: 'Join VIP Telegram Group' });
    const href = (await vip.getAttribute('href')) ?? '';
    check('Verify A: "Join VIP Telegram Group" → demo invite (never the bot token)', /^https:\/\/t\.me\/\+DEMO-/.test(href) && !/bot\d+:/.test(await page.content()), href);
    check('Verify A: form hidden while result shown', await page.locator('form[data-form="coinswitch-claim"]').isHidden());
    const rec = findRec('9876543210', 'CS10001');
    check('Verify A: verified record persisted server-side', rec?.status === 'verified' && rec?.invite?.url === href);
    check('Verify A: no page errors', errs.length === 0, errs.join(';'));
    await page.close();
    // Duplicate submission → same record, same still-valid link, no new invite
    const before = findRec('9876543210', 'CS10001')?.invitesCreated;
    const again = await verifyOnce('9876543210', 'CS10001');
    const href2 = await again.panel.locator('a', { hasText: 'Join VIP Telegram Group' }).getAttribute('href');
    const after = findRec('9876543210', 'CS10001');
    check('Verify A: duplicate submit reuses the valid invite (no new link)', href2 === href && after?.invitesCreated === before, `${before}→${after?.invitesCreated}`);
    check('Verify A: one record per identifier pair', Object.values(readRecords()).filter((r) => r.identifiers?.registeredMobile === '9876543210' && r.identifiers?.accountId === 'CS10001').length === 1);
    await again.page.close();
  }

  // Case B — FALSE → campaign steps not completed
  {
    const { page, panel } = await verifyOnce('9876543211', 'CS10002');
    const text = await panel.innerText();
    check('Verify B: state incomplete', (await panel.getAttribute('data-state')) === 'incomplete');
    check('Verify B: incomplete message + no VIP link', /Campaign steps not completed/.test(text) && (await panel.locator('a', { hasText: 'Join VIP' }).count()) === 0);
    await page.close();
  }

  // Someone else's user ID with a different mobile must NOT unlock that record
  {
    const { page, panel } = await verifyOnce('9876543212', 'CS10001');
    check('Verify security: mismatched mobile + ID does not verify', (await panel.getAttribute('data-state')) !== 'verified' && (await panel.locator('a', { hasText: 'Join VIP' }).count()) === 0, await panel.getAttribute('data-state'));
    await page.close();
  }

  // Case C — not found → exact client message + Check Again; 24h anchored to the FIRST attempt
  {
    const mobile = `90000${suffix.slice(0, 5)}`;
    const id = `CSNEW${suffix}`;
    const { page, panel } = await verifyOnce(mobile, id);
    const text = (await panel.innerText()).replace(/\s+/g, ' ');
    check('Verify C: state pending', (await panel.getAttribute('data-state')) === 'pending');
    check('Verify C: exact message', text.includes('Your details have been submitted') && text.includes('Verification data may take some time to update. Please check again after 24 hours.'), text.slice(0, 200));
    check('Verify C: Check Again button', (await panel.locator('button', { hasText: 'Check again' }).count()) === 1);
    const first = findRec(mobile, id)?.firstNotFoundAt;
    check('Verify C: first attempt time stored', !!first);
    // Immediate re-check → cooldown, result kept, anchor unchanged
    await panel.locator('button', { hasText: 'Check again' }).click();
    await page.waitForFunction(() => /wait/i.test(document.querySelector('[data-vp-note]')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => {});
    check('Verify C: re-check within cooldown is throttled, result kept', /wait \d+ seconds/i.test((await panel.locator('[data-vp-note]').textContent()) ?? '') && (await panel.getAttribute('data-state')) === 'pending');
    // Returning visitor: reload restores the verification from the server (signed ticket only in the browser)
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('[data-verify-panel]:not([hidden])', { timeout: 8000 }).catch(() => {});
    check('Verify C: returning visitor sees saved status', await panel.isVisible());
    const ls = await page.evaluate(() => localStorage.getItem('twa-csw-verify') ?? '');
    check('Verify C: browser stores only a signed ticket (no identifiers)', /"ticket":"[0-9a-f]{32}\./.test(ls) && !ls.includes(mobile) && !ls.includes(id));
    // Simulate: 23h after the first attempt → still pending; anchor not restarted
    const shift = (hours) => {
      const all = readRecords();
      const r = Object.values(all).find((x) => x.identifiers?.registeredMobile === mobile);
      r.firstNotFoundAt = new Date(Date.now() - hours * 3_600_000).toISOString();
      r.lastCheckAt = new Date(Date.now() - 5 * 60_000).toISOString();
      writeFileSync(RECORDS, JSON.stringify(all, null, 1));
      return r.firstNotFoundAt;
    };
    const ticket = JSON.parse(ls).ticket;
    const recheck = async () => (await (await fetch(`${base}/api/verify/coinswitch`, { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ ticket }) })).json()).verification;
    const anchor23 = shift(23);
    const v23 = await recheck();
    check('Verify C: within 24h of first attempt → still pending', v23?.state === 'pending', v23?.state);
    check('Verify C: 24h anchor never restarted by re-checks', findRec(mobile, id)?.firstNotFoundAt === anchor23);
    shift(25);
    const v25 = await recheck();
    check('Verify C: after 24h from first attempt → not found (final)', v25?.state === 'not_found', v25?.state);
    await page.close();
  }

  // Unknown / forged tickets
  {
    const r = await fetch(`${base}/api/verify/coinswitch`, { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ ticket: 'a'.repeat(32) + '.' + 'b'.repeat(43) }) });
    check('Verify API: forged ticket → 404, nothing exposed', r.status === 404);
    const x = await fetch(`${base}/api/verify/coinswitch`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{}' });
    check('Verify API: cross-origin rejected', x.status === 403, String(x.status));
    const raw = await (await fetch(`${base}/api/verify/coinswitch`, { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ ticket: 'x' }) })).text();
    check('Verify API: no sheet contents in responses', !/CS1000|987654321/.test(raw));
  }
}

/* 2. SHARK — recovery phrase blocked, then valid claim */
if (run(3)) {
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
  await pace();
  await f.locator('button[type=submit]').click();
  await page.waitForTimeout(400);
  check('SHARK: recovery phrase blocked', /recovery phrase/i.test((await f.locator('[data-error-for=txRef]').textContent()) ?? ''));
  await f.locator('[name=txRef]').fill('ORD-2026-001');
  await pace();
  await f.locator('button[type=submit]').click();
  await page.waitForSelector('[data-success-modal][open]', { timeout: 10000 });
  check('SHARK: valid claim succeeds', /^TWA-SHK-/.test(((await page.locator('[data-success-ref-value]').textContent()) ?? '').trim()));
  await page.close();
}

/* 3. API hardening */
if (run(4)) {
  const ctx = await browser.newContext();
  await pace();
  const r1 = await ctx.request.post(`${base}/api/submit`, { data: { formId: 'coinswitch-claim', values: {} }, headers: { origin: base } });
  check('API: rejects submission without valid token', r1.status() === 400, `(${r1.status()})`);
  const r2 = await ctx.request.post(`${base}/api/submit`, { data: { formId: 'contact', values: {} }, headers: { origin: 'https://evil.example' } });
  check('API: rejects cross-origin POST', r2.status() === 403, `(${r2.status()})`);
  // Server-side validation is authoritative: bypass the browser entirely.
  const tok = async () => { const t = (await (await ctx.request.get(`${base}/api/form-token`)).json()).token; await new Promise((r) => setTimeout(r, 2700)); return t; };
  const post = async (formId, values, extra = {}) => { await pace(); return ctx.request.post(`${base}/api/submit`, { data: { formId, values, token: await tok(), ...extra }, headers: { origin: base } }); };
  const bad = await post('coinswitch-claim', { fullName: ' ', mobile: '98765abcde', registeredMobile: '987654321', accountId: 'has space', consent: false });
  const be = (await bad.json()).errors ?? {};
  check('API: invalid payload → 422 with per-field errors', bad.status() === 422 && be.fullName && /numbers only/.test(be.mobile ?? '') && /exactly 10 digits/.test(be.registeredMobile ?? '') && /spaces/.test(be.accountId ?? '') && be.consent, JSON.stringify(be));
  const bad2 = await post('ind-claim', { fullName: 'Test Trader', mobile: '+919876543210', registeredMobile: '98765432101', consent: true });
  const be2 = (await bad2.json()).errors ?? {};
  check('API: +91 prefix / 11 digits rejected server-side', bad2.status() === 422 && be2.mobile && be2.registeredMobile, JSON.stringify(be2));
  const bad3 = await post('contact', { name: 'Test User', email: 'not-an-email@', topic: 'offers', message: 'short', consent: true });
  const be3 = (await bad3.json()).errors ?? {};
  check('API: bad email + too-short message rejected', bad3.status() === 422 && be3.email && /at least 10/.test(be3.message ?? ''), JSON.stringify(be3));
  const bad4 = await post('contact', { name: 'Test User', email: 'a@example.com', topic: 'offers', message: 'x'.repeat(2001), consent: true });
  check('API: message over 2000 characters rejected', bad4.status() === 422 && /2000/.test((await bad4.json()).errors?.message ?? ''));
  const bad5 = await post('constructor', {});
  check('API: unknown form id rejected', bad5.status() === 400, String(bad5.status()));
  const okVals = { fullName: '  Test   Trader ', mobile: '9812345670', registeredMobile: '9812345670', accountId: `IND-${Date.now().toString(36)}`, consent: true };
  const ok1 = await post('ind-claim', okVals, { idempotencyKey: `k-${Date.now()}-a` });
  const j1 = await ok1.json();
  check('API: valid claim stored with trimmed values', ok1.status() === 200 && stored('ind-claim', j1.reference)?.values?.fullName === 'Test Trader', JSON.stringify(j1));
  const ok2 = await post('ind-claim', okVals, { idempotencyKey: `k-${Date.now()}-b` });
  const j2 = await ok2.json();
  check('API: identical resubmission → same reference, no second record', j2.reference === j1.reference && j2.duplicate === true, `${j1.reference} / ${j2.reference}`);
  await ctx.close();
}

/* 4. Failed submission → honest error, never a success message */
if (run(5)) for (const [path, formId, fill] of [
  ['/contact', 'contact', async (f) => { await f.locator('[name=name]').fill('Test User'); await f.locator('[name=email]').fill('test@example.com'); await f.locator('[name=topic]').selectOption('offers'); await f.locator('[name=message]').fill('Hello, testing the error state.'); await f.locator('[name=consent]').check(); }],
  ['/partners/coinswitch', 'coinswitch-claim', async (f) => { await f.locator('[name=fullName]').fill('Test Trader'); await f.locator('[name=mobile]').fill('9876543210'); await f.locator('[name=registeredMobile]').fill('9876543210'); await f.locator('[name=accountId]').fill('CS10001'); await f.locator('[name=consent]').check(); }],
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

/* 5. Homepage structure & navigation (mobile, touch) */
if (run(6)) {
  const page = await newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  const order = await page.evaluate(() => ['gold-crypto', 'live', 'contact'].map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? -1));
  check('Home: section order Offers → Live → Contact', order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), order.join(','));
  check('Home: "Follow & join" section removed (socials stay in the footer)', (await page.locator('#channels').count()) === 0 && !/Follow & join/i.test(await page.locator('main').innerText()) && (await page.locator('footer .footer-social a').count()) >= 3);
  check('Home: no separate Indian-markets section further down', (await page.locator('section#indian-markets').count()) === 0 && (await page.locator('#gold-crypto #indian-markets').count()) === 1);
  const gcTop = await page.evaluate(() => document.getElementById('gold-crypto').getBoundingClientRect().top);
  check('Home: Gold & Crypto starts within the first mobile screen', gcTop < 852, String(Math.round(gcTop)));
  const gc = await page.locator('#gold-crypto-offers a.oc__btn').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  check('Home: Gold & Crypto = CoinSwitch, ELEFIN, SHARK Exchange', gc.join() === '/partners/coinswitch,/partners/elefin,/partners/shark-exchange', gc.join());
  check('Home: Gold & Crypto shown first, Indian markets hidden until chosen', (await page.locator('#gold-crypto-offers').isVisible()) && (await page.locator('#indian-markets').isHidden()));
  check('Home: every Gold & Crypto card has its CTA on screen without hover', (await page.locator('#gold-crypto-offers a.oc__btn').count()) === 3);
  // Mobile carousel: horizontal track, identical cards, real touch swipe.
  const track = page.locator('#gold-crypto-offers [data-track-list]');
  const tr = await track.evaluate((t) => ({ ox: getComputedStyle(t).overflowX, snap: getComputedStyle(t).scrollSnapType, sw: t.scrollWidth, cw: t.clientWidth }));
  check('Mobile offers: horizontal swipe carousel (scroll-snap), not a vertical stack', tr.ox === 'auto' && /x/.test(tr.snap) && tr.sw > tr.cw * 2, JSON.stringify(tr));
  const dims = await page.locator('#gold-crypto-offers [data-slide]').evaluateAll((els) => els.map((e) => `${e.offsetWidth}x${e.offsetHeight}`));
  check('Mobile offers: all cards identical size (incl. Indian-markets entry)', dims.length === 4 && new Set(dims).size === 1, dims.join(' '));
  const clipped = await page.locator('#gold-crypto .oc__benefit, #gold-crypto .oc__r, #gold-crypto .oc__btn').evaluateAll((els) => els.filter((e) => e.scrollHeight > e.clientHeight + 1 || e.getBoundingClientRect().bottom > e.closest('.oc').getBoundingClientRect().bottom + 0.5).map((e) => e.textContent.trim().slice(0, 30)));
  check('Mobile offers: no card text clipped or overflowing', clipped.length === 0, clipped.join(' | '));
  // Focus blur: card in focus sharp, the others blurred + dimmed (from scroll position, no taps).
  const fx = (sel) => page.locator(`${sel} [data-slide]`).evaluateAll((els) => els.map((e) => { const cs = getComputedStyle(e); return { focus: e.classList.contains('is-focus'), blur: /blur/.test(cs.filter), op: Number(cs.opacity) }; }));
  const sharpOnly = (list, k) => list.every((c, n) => (n === k ? c.focus && !c.blur && c.op === 1 : !c.focus && c.blur && c.op < 1));
  let f0 = await fx('#gold-crypto-offers');
  check('Mobile focus: first card sharp, others blurred + dimmed', sharpOnly(f0, 0), JSON.stringify(f0));
  const peek = await track.evaluate((t) => { const s = t.querySelectorAll(':scope > [data-slide]')[1].getBoundingClientRect(); return Math.round(innerWidth - s.left); });
  check('Mobile focus: part of the next card stays visible', peek >= 24 && peek < 120, `${peek}px`);
  const cdp = await page.context().newCDPSession(page);
  await track.scrollIntoViewIfNeeded();
  const box = await track.boundingBox();
  const swipe = async (tl = track) => {
    await tl.scrollIntoViewIfNeeded();
    const bx = await tl.boundingBox();
    const y = Math.round(bx.y + bx.height / 2), x0 = Math.round(bx.width * 0.85);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
    for (let i = 1; i <= 12; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - i * 22, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(700);
  };
  await swipe();
  const sl1 = await track.evaluate((t) => t.scrollLeft);
  check('Mobile offers: one touch swipe = one card (snap)', sl1 > 200 && sl1 < box.width, String(sl1));
  f0 = await fx('#gold-crypto-offers');
  check('Mobile focus: after a swipe the new card becomes sharp', sharpOnly(f0, 1), JSON.stringify(f0));
  const links = await page.locator('#gold-crypto-offers [data-slide]:not(.is-focus) a.oc__btn').evaluateAll((els) => els.map((e) => getComputedStyle(e).pointerEvents));
  check('Mobile focus: blur never blocks touch (links stay tappable)', links.length > 0 && links.every((p) => p !== 'none'), links.join());
  await swipe();
  await swipe();
  const sl = await track.evaluate((t) => t.scrollLeft);
  check('Mobile offers: touch swipes reach the end of the carousel', sl >= (await track.evaluate((t) => t.scrollWidth - t.clientWidth)) - 2, String(sl));
  const dotOn = await page.locator('#gold-crypto-offers [data-dots] span').evaluateAll((els) => els.findIndex((e) => e.classList.contains('is-on')));
  check('Mobile offers: position dots follow the swipe', dotOn === 3, String(dotOn));
  f0 = await fx('#gold-crypto-offers');
  check('Mobile focus: Indian Markets entry (last slide) in focus at the end', sharpOnly(f0, 3), JSON.stringify(f0));
  const endBtn = page.locator('#gold-crypto-offers [data-switch-slide] button');
  check('Mobile offers: Indian Markets entry at the end of the carousel', (await endBtn.isVisible()) && /Looking for Indian market offers\?/.test(await page.locator('#gold-crypto-offers [data-switch-slide]').innerText()));
  await endBtn.click();
  await page.waitForTimeout(500);
  const imHref = await page.locator('#indian-markets a.oc__btn').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  check('Mobile offers: entry reveals Upstox + LEMONN + INDmoney cards', (await page.locator('#indian-markets').isVisible()) && (await page.locator('#gold-crypto-offers').isHidden()) && imHref.join() === '/partners/upstox,/partners/lemonn,/partners/ind', imHref.join());
  const imDims = await page.locator('#indian-markets [data-slide]').evaluateAll((els) => els.map((e) => `${e.offsetWidth}x${e.offsetHeight}`));
  check('Mobile offers: Indian cards use the same card format/size', imDims.length === 3 && new Set([...imDims, dims[0]]).size === 1, imDims.join(' '));
  check('Indian Markets: no return card at the end', (await page.locator('#indian-markets [data-switch-slide], #indian-markets .hub__toggle').count()) === 0);
  const imTrack = page.locator('#indian-markets [data-track-list]');
  check('Indian Markets: same horizontal scroll-snap carousel', (await imTrack.evaluate((t) => getComputedStyle(t).scrollSnapType)).includes('x') && (await imTrack.evaluate((t) => t.scrollWidth > t.clientWidth)));
  let f1 = await fx('#indian-markets');
  check('Indian Markets: focus blur on the carousel too', sharpOnly(f1, 0), JSON.stringify(f1));
  await swipe(imTrack);
  f1 = await fx('#indian-markets');
  check('Indian Markets: swipe brings LEMONN into focus', sharpOnly(f1, 1), JSON.stringify(f1));
  const segTop = await page.evaluate(() => document.querySelector('.hub__seg').getBoundingClientRect().top - document.getElementById('gold-crypto').getBoundingClientRect().top);
  check('Category switch sits at the top of the offers section', segTop < 120, String(Math.round(segTop)));
  check('Mobile offers: segmented control reflects the category', (await page.locator('.hub__seg [data-hub-set="in"]').getAttribute('aria-pressed')) === 'true');
  await page.locator('.hub__seg [data-hub-set="gc"]').click();
  await page.waitForTimeout(400);
  check('Mobile offers: switch back to Gold & Crypto', (await page.locator('#gold-crypto-offers').isVisible()) && (await page.locator('#indian-markets').isHidden()));
  await page.evaluate(() => scrollTo(0, 0));
  const gone = await page.evaluate(() => { const a = document.getElementById('live').getBoundingClientRect(), b = document.querySelector('.community').getBoundingClientRect(); return { shown: [...document.querySelectorAll('#offers, main [data-campaign]')].filter((e) => e.getClientRects().length).length, gap: Math.round(b.top - a.bottom) }; });
  check('Home: Offers & Giveaways hidden while no campaign is live, no gap left', gone.shown === 0 && gone.gap === 0 && !/Offers & Giveaways/.test(await page.locator('main').innerText()), JSON.stringify(gone));
  const T = Date.parse('2027-01-15T12:00:00+05:30');
  const lv = (status, startDate, endDate) => isLiveNow({ status, startDate, endDate }, T);
  check('Campaign rule: only dated, running campaigns are live on the homepage',
    lv('live', '2027-01-10T00:00:00+05:30', '2027-01-20T00:00:00+05:30') && lv('upcoming', '2027-01-10T00:00:00+05:30', null) && lv('live', null, '2027-01-20T00:00:00+05:30') &&
    !lv('live', null, null) && !lv('live', '2027-01-16T00:00:00+05:30', null) && !lv('live', '2027-01-01T00:00:00+05:30', '2027-01-14T00:00:00+05:30') && !lv('completed', '2027-01-10T00:00:00+05:30', '2027-01-20T00:00:00+05:30'));
  const tagText = ((await page.locator('#live [data-state-tag]').textContent()) ?? '').trim();
  check('Home: Live Now never claims “live” without the API (shows schedule or latest video)', !/live now/i.test(tagText) && (await page.locator('#live iframe').count()) === 0, tagText);
  check('Home: published schedule shown (Monday to Friday, 8:00 PM – 10:30 PM IST)', /Monday to Friday/.test(await page.locator('#live').innerText()) && /8:00 PM – 10:30 PM/.test(await page.locator('#live').innerText()) && /Monday to Friday,\s*8:00 PM – 10:30 PM IST/.test(await page.locator('.hero').innerText()) && /LIVE · 8:00–10:30 PM/.test(await page.locator('.hero .rail').innerText()));
  check('Home: no old 7 PM – 10 PM schedule anywhere', !/\b7 PM – 10 PM|\b7–10 PM|\b7:00 PM/.test(await page.locator('body').innerText()) && !/\b7 PM|7–10 PM/.test((await page.locator('meta[name=description]').getAttribute('content')) ?? ''));
  check('Home: hero has no photo, avatar or initials (Part J.4)', (await page.locator('.hero img').count()) === 0 && !/\bAJ\b/.test(await page.locator('.hero').innerText()));
  check('Home: hero CTAs Explore Offers + Watch Live', (await page.locator('.hero a', { hasText: 'Explore Offers' }).count()) === 1 && (await page.locator('.hero a', { hasText: 'Watch Live' }).count()) === 1);
  const cards = await page.locator('#gold-crypto-offers .oc:not(.oc--switch)').evaluateAll((els) => els.map((e) => getComputedStyle(e).getPropertyValue('--tone').trim()));
  check('Home: offer cards visually distinct (own accent each)', new Set(cards).size === 3, cards.join());
  check('Home: each offer card has category, benefit, requirements, CTA', (await page.locator('#gold-crypto-offers .oc .oc__cat').count()) === 3 && (await page.locator('#gold-crypto-offers .oc .oc__benefit').count()) === 3 && (await page.locator('#gold-crypto-offers .oc .oc__req li').count()) === 9);
  check('Home: live section has Watch on YouTube + Join Telegram', (await page.locator('#live a', { hasText: /Watch on YouTube|Watch live/i }).count()) >= 1 && (await page.locator('#live a', { hasText: 'Join Telegram' }).count()) === 1);
  check('Home: hero positioning', /Gold & Crypto Live Trading in Hindi/.test((await page.locator('h1').innerText()).replace(/\s+/g, ' ')) && /Understand the market\. Follow the levels\. Learn the reasoning\./.test(await page.locator('.hero').innerText()));
  const hrefs = await page.locator('a[href]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  for (const [label, url] of [['YouTube', 'https://www.youtube.com/@TradingwithAnkitYT'], ['Telegram channel', 'https://t.me/tradewankit'], ['Telegram community', 'https://t.me/addlist/P5KUfoiTKA44MDI9'], ['Instagram', 'https://www.instagram.com/ankit_jain__aj/']])
    check(`Home: ${label} link configured`, hrefs.some((h) => h?.startsWith(url)));
  check('Footer: SEBI / educational disclaimer visible', /not a SEBI-registered investment adviser/.test(await page.locator('footer').innerText()));
  check('Home: community heading + Telegram link', /Trade together\. Grow together\./.test(await page.locator('.community h2').innerText()) && /t\.me\//.test((await page.locator('.community .btn').getAttribute('href')) ?? ''));
  check('Home: support hours shown', /Monday – Friday, 9 AM – 9 PM IST/.test(await page.locator('#contact').innerText()));
  check('Home: no floating WhatsApp button', (await page.locator('.wa-fab, [data-wa-fab]').count()) === 0);
  check('Home: no demo/sample prices', !/demo/i.test(await page.locator('[data-ticker]').innerText()));
  await page.waitForTimeout(2500);
  const btc = (await page.locator('[data-quote="btc"] [data-price]').first().textContent()) ?? '';
  check('Ticker: BTC shows a real price', /\$\d/.test(btc), btc);
  const tk = await page.locator('[data-ticker-list]').innerText();
  check('Ticker: no Indian market instruments', !/NIFTY|SENSEX|BANK ?NIFTY|NSE|BSE/i.test(tk), tk.replace(/\s+/g, ' ').slice(0, 120));
  check('Ticker: Gold, Silver, BTC, ETH (+ gated WTI, NDX, SPX, DXY) in order', (await page.locator('[data-ticker-list] [data-quote]').evaluateAll((els) => els.map((e) => e.dataset.quote))).join() === 'xauusd,xagusd,btc,eth,wti,ndx,spx,dxy');
  check('Ticker: licence-gated instruments (WTI, NDX, SPX, DXY) hidden without a licensed feed', (await page.locator('[data-ticker-list] [data-group="global"]:not([hidden])').count()) === 0);
  const silver = await page.locator('[data-ticker-list] [data-quote="xagusd"]').evaluate((n) => ({ hidden: n.hidden, price: n.querySelector('[data-price]').textContent, title: n.title }));
  check('Ticker: SILVER real price with timestamp + source', silver.hidden || (/\$\d/.test(silver.price) && /as of .*IST/.test(silver.title) && /Source:/.test(silver.title)), JSON.stringify(silver));
  const gold = await page.locator('[data-quote="xauusd"]').first().evaluate((n) => ({ hidden: n.hidden, price: n.querySelector('[data-price]').textContent, note: n.querySelector('[data-note]').textContent }));
  check('Ticker: GOLD shows a real price or an honest "Unavailable"', !gold.hidden && (/\$\d/.test(gold.price) || (gold.price === '—' && /unavailable/i.test(gold.note))), JSON.stringify(gold));
  const clock = ((await page.locator('[data-clock-time]').textContent()) ?? '').trim();
  check('Header: live IST clock', /^\d\d:\d\d [AP]M$/.test(clock), clock);
  const bar = page.locator('[data-bottom-cta-link]');
  const isGold = (sel) => page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return { ok: c.backgroundColor === 'rgb(224, 172, 36)' && !/255, 122, 26|255, 148, 25/.test(c.backgroundImage), bg: c.backgroundColor }; });
  const barGold = await isGold('[data-bottom-cta]');
  check('Bottom bar: "Get Free VIP Access", solid gold', /^get free vip access$/i.test(((await bar.textContent()) ?? '').trim()) && barGold.ok, barGold.bg);
  for (const sel of ['#gold-crypto-offers a.oc__btn', '.hero .btn--primary', '.site-header .hcta', '#live .btn--primary']) {
    const g = await isGold(sel);
    check(`Primary CTA is solid gold: ${sel}`, g.ok, g.bg);
  }
  await bar.click();
  await page.waitForTimeout(500);
  check('Bottom bar: scrolls to Gold & Crypto', Math.abs(await page.evaluate(() => document.getElementById('gold-crypto').getBoundingClientRect().top)) < 120);
  const live = await page.locator('.site-header .hcta').evaluate((e) => ({ href: e.getAttribute('href'), target: e.target, text: e.textContent.trim() }));
  check('Header: LIVE opens the YouTube channel in a new tab', live.href === 'https://www.youtube.com/@TradingwithAnkitYT' && live.target === '_blank' && /^LIVE/.test(live.text), JSON.stringify(live));
  await page.locator('[data-drawer-open]').click();
  const nav = (await page.locator('[data-drawer] .drawer__link').allTextContents()).map((t) => t.trim());
  check('Mobile nav: Home · Offers & Giveaways · Gold & Crypto · Indian Markets · About · Contact', nav.join('|') === 'Home|Offers & Giveaways|Gold & Crypto|Indian Markets|About|Contact', nav.join('|'));
  await page.locator('[data-drawer] [data-menu-toggle]').first().click();
  await page.waitForTimeout(400);
  const dl = await page.locator('[data-drawer] #dmenu-gold-crypto a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  check('Mobile nav: Gold & Crypto expands to 3 brands', dl.join() === '/partners/coinswitch,/partners/elefin,/partners/shark-exchange', dl.join());
  await page.locator('[data-drawer] #dmenu-gold-crypto a').first().click();
  await page.waitForURL('**/partners/coinswitch');
  check('Mobile nav: tapping CoinSwitch opens its page', /\/partners\/coinswitch$/.test(page.url()));
  check('Home: no page errors', errs.length === 0, errs.join(';'));
  await page.close();
}

/* 5b. Desktop offers: equal cards + "Looking for Indian market offers?" switch; deep links */
if (run(7)) for (const w of [1440, 1024]) {
  const page = await newPage({ viewport: { width: w, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  const d = await page.locator('#gold-crypto-offers .oc:not(.oc--switch)').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.top)}`; }));
  check(`Desktop ${w}: three Gold & Crypto cards, identical size, one row`, d.length === 3 && new Set(d).size === 1, d.join(' '));
  const logos = await page.locator('#gold-crypto-offers .oc__brand').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top - e.closest('.oc').getBoundingClientRect().top)));
  const btns = await page.locator('#gold-crypto-offers a.oc__btn').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  check(`Desktop ${w}: logo + CTA positions aligned across cards`, new Set(logos).size === 1 && new Set(btns).size === 1, `${logos} / ${btns}`);
  check(`Desktop ${w}: small category switch visible at the top; carousel-only slide hidden`, (await page.locator('.hub__seg').isVisible()) && (await page.locator('#gold-crypto-offers [data-switch-slide]').isHidden()));
  const blurred = await page.locator('#gold-crypto [data-slide]').evaluateAll((els) => els.filter((e) => /blur/.test(getComputedStyle(e).filter) || Number(getComputedStyle(e).opacity) < 1).length);
  check(`Desktop ${w}: no blur on desktop cards`, blurred === 0, String(blurred));
  const first = page.locator('#gold-crypto-offers .oc').first();
  await first.hover();
  await page.waitForTimeout(200);
  const hov = await first.evaluate((e) => ({ dash: getComputedStyle(e.querySelector('.oc__spark polyline')).strokeDashoffset, bd: getComputedStyle(e).borderTopColor }));
  check(`Desktop ${w}: hover draws the card's chart line + highlights the border`, /^0(px)?$/.test(hov.dash) && hov.bd !== 'rgb(51, 51, 51)', JSON.stringify(hov));
  const toggle = page.locator('#gold-crypto-offers .hub__toggle');
  check(`Desktop ${w}: prominent "Looking for Indian market offers?" button`, (await toggle.isVisible()) && /Looking for Indian market offers\?/.test(await toggle.innerText()));
  await toggle.click();
  await page.waitForTimeout(600);
  const id = await page.locator('#indian-markets .oc:not(.oc--switch)').evaluateAll((els) => els.map((e) => `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
  check(`Desktop ${w}: reveals Upstox + LEMONN + INDmoney in the same card size`, (await page.locator('#indian-markets').isVisible()) && id.length === 3 && id.every((x) => x === d[0].split('@')[0]), id.join(' '));
  check(`Desktop ${w}: no back button/card in Indian Markets`, (await page.locator('#indian-markets .hub__toggle, #indian-markets [data-switch-slide]').count()) === 0);
  await page.locator('.hub__seg [data-hub-set="gc"]').click();
  await page.waitForTimeout(500);
  check(`Desktop ${w}: top switch returns to Gold & Crypto`, (await page.locator('#gold-crypto-offers').isVisible()) && (await page.locator('#indian-markets').isHidden()));
  check(`Desktop ${w}: no page errors`, errs.length === 0, errs.join(';'));
  await page.close();
}
if (run(8)) {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/#indian-markets`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  check('Deep link /#indian-markets opens the Indian category', (await page.locator('#indian-markets').isVisible()) && (await page.locator('#gold-crypto-offers').isHidden()));
  const top = await page.evaluate(() => document.getElementById('gold-crypto').getBoundingClientRect().top);
  check('Deep link /#indian-markets scrolls to the offers', Math.abs(top) < 140, String(Math.round(top)));
  await page.goto(`${base}/about`, { waitUntil: 'networkidle' });
  await page.goto(`${base}/#indian-markets`, { waitUntil: 'networkidle' }); // = the nav "Indian Markets" href
  await page.waitForTimeout(500);
  check('Nav "Indian Markets" from another page lands on the Indian category', await page.locator('#indian-markets').isVisible());
  await page.close();
}

/* 6. Desktop nav dropdowns */
if (run(9)) {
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
const REFERRAL = /Trade with Ankit, or Market Breakout Live \(MBL\)/;
const BRANDS = {
  coinswitch: { steps: 3, account: null, form: 'coinswitch-claim', faq: true, text: [/Gold & Crypto Trading Course/, /US Stocks VIP Club/, /MRR Indicator/, /Verify & unlock VIP access/, /check again after 24 hours/i] },
  elefin: { steps: 3, account: /partners\.elefin\.com/, extra: [['@MBLGoldBot', /t\.me\/MBLGoldBot/]], text: [/minimum deposit of \$50/, /Partner code: mbl/, /account opened through the link on this page/] },
  'shark-exchange': { steps: 2, account: /sharkexchange\.in/, form: 'shark-claim', text: [/complete your first trade/i, /We reply within 48 hours/] },
  upstox: { steps: 3, account: /infperf\.onelink\.me\/1W2f\/98nws57q/, form: 'upstox-claim', faq: true, noPoster: true, text: [/Complete your first F&O trade on Upstox/, /Search MRR in the indicator tab on Upstox/] },
  lemonn: { steps: 3, account: /lemonn\.co\.in/, extra: [['Join the VIP Club', /t\.me\/addlist\//], ['Pro Intraday Course', /mbl-trading-course\.vercel\.app/]], faq: true, text: [/Complete your first F&O trade on LEMONN/, /Search MRR in the indicator tab on LEMONN/] },
  ind: { steps: 3, account: /indmoney\.onelink\.me/, form: 'ind-claim', faq: true, text: [/Complete your first F&O trade on INDmoney/, /Search MRR in the indicator tab on INDmoney/] },
};
if (run(10)) for (const [slug, b] of Object.entries(BRANDS)) {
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
  check(`${slug}: no "to be confirmed" placeholders left`, (await page.locator('main .tbc').count()) === 0);
  const brandText = body.replace(/@MBLGoldBot|Partner code: mbl|Market Breakout Live \(MBL\)/gi, '');
  check(`${slug}: MBL named only in the claims bot, partner code and disclosure`, !/\bMBL\b|Market Breakout/i.test(brandText), brandText.match(/.{40}\bMBL\b.{20}/i)?.[0]);
  if (slug !== 'coinswitch') check(`${slug}: disclosure says who may be paid`, REFERRAL.test(await page.locator('#disclosures').textContent()));
  if (slug !== 'coinswitch') check(`${slug}: no CoinSwitch wording`, !/coinswitch/i.test(body));
  if (b.noPoster) check(`${slug}: poster section left out until artwork exists`, (await page.locator('#offer').count()) === 0);
  else {
    const img = page.locator('#offer .poster img');
    await img.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => { const i = document.querySelector('#offer .poster img'); return i.complete && i.naturalWidth > 0; });
    const pr = await img.evaluate((i) => { const r = i.getBoundingClientRect(); return { src: i.getAttribute('src'), w: r.width, shown: r.width / r.height, natural: i.naturalWidth / i.naturalHeight }; });
    check(`${slug}: official poster, whole and undistorted`, (await img.count()) === 1 && pr.src === `/posters/${slug}-poster.webp` && pr.w > 300 && Math.abs(pr.shown - pr.natural) < 0.01, JSON.stringify(pr));
    await page.locator('.offer__art').click();
    check(`${slug}: poster opens full size`, (await page.locator('[data-media-modal][open] img').getAttribute('src')) === `/posters/${slug}-poster.webp`);
    await page.keyboard.press('Escape');
  }
  check(`${slug}: SEBI disclaimer in disclosures`, /not a SEBI-registered investment adviser/.test(await page.locator('#disclosures').textContent()));
  if (b.faq) {
    check(`${slug}: FAQ collapsed initially`, (await page.locator('.faq__item[open]').count()) === 0 && (await page.locator('.faq__item').count()) >= 5);
    await page.locator('.faq__q').first().click();
    await page.locator('.faq__q').nth(1).click();
    check(`${slug}: FAQ opens one item at a time`, (await page.locator('.faq__item[open]').count()) === 1);
  } else check(`${slug}: no FAQ section (as on MBL)`, (await page.locator('#help').count()) === 0);
  check(`${slug}: risk + affiliate disclosure visible`, (await page.locator('#disclosures').isVisible()) && /affiliate/i.test(await page.locator('#disclosures').innerText()));
  const vip = page.locator('.bottom-cta__btn');
  check(`${slug}: bottom bar "Get Free VIP Access" → the steps, not the registration page`, /get free vip access/i.test((await vip.textContent()) ?? '') && (await vip.getAttribute('href')) === '#how-it-works');
  check(`${slug}: no page errors`, errs.length === 0, errs.join(';'));
  await page.close();
}

/* 8. Pending link shows a notice instead of navigating */
if (run(11)) {
  const page = await newPage();
  await page.goto(`${base}/partners/coinswitch`, { waitUntil: 'networkidle' });
  await page.locator('.phero .btn--primary').first().click();
  await page.waitForTimeout(300);
  check('Pending link: toast notice, stays on page', (await page.locator('.toast').count()) === 1 && /\/partners\/coinswitch$/.test(page.url()));
  await page.close();
}

/* 9. About + Offers pages */
if (run(12)) {
  const page = await newPage({ viewport: { width: 393, height: 852 } });
  await page.goto(`${base}/about`, { waitUntil: 'networkidle' });
  check('About: heading “Hi, I’m Ankit Jain.”', /Hi, I’m Ankit Jain\./.test(await page.locator('h1').innerText()));
  check('About: real photo shown', /\/founder\/ankit(-480)?\.webp/.test((await page.locator('.ab__photo img').evaluate((i) => i.currentSrc || i.src)) ?? ''));
  const ph = await page.locator('.ab__photo img').evaluate((i) => { const r = i.getBoundingClientRect(); return { box: r.width / r.height, file: i.naturalWidth / i.naturalHeight, w: Math.round(r.width) }; });
  check('About: portrait uses the 4:5 crop, undistorted, compact on mobile', Math.abs(ph.box - 0.8) < 0.01 && Math.abs(ph.file - 0.8) < 0.01 && ph.w <= 280, JSON.stringify(ph));
  check('About: journey timeline (3 chapters)', (await page.locator('.tl__item').count()) === 3);
  const about = ((await page.locator('main').textContent()) ?? '').replace(/\s+/g, ' ');
  const VERBATIM = ['Trader & Entrepreneur', 'From Indian markets to Gold & Crypto, my approach to trading has always been simple – patience, discipline and risk management.', 'On Trade with Ankit, I trade live in Hindi and share what I see on the charts, why I take a trade and when I choose to stay out.', 'Never force a trade. Wait for your setup.', 'Gold (XAUUSD) · Bitcoin (BTC) · Crypto', 'US economic events – CPI, NFP and Federal Reserve announcements', 'How gold and crypto react to these events', 'Trading psychology', 'Join Me Live', '8:00 PM – 10:30 PM IST.', 'Gold & Crypto Live Trading in Hindi.', 'Srujan Gaurkar and I built Investographer, home to India’s biggest trading podcast, with over 1 million subscribers on YouTube.', 'We took trading education live, sharing our analysis and trading decisions in the Indian stock market in real time.', 'I bring the same approach to global markets, trading Gold & Crypto live in Hindi during the New York session.', 'Let’s Trade & Learn Together.', 'Stay connected beyond the live sessions. Join my free Telegram community for market updates, analysis and trading insights.'];
  const missing = VERBATIM.filter((t) => !about.includes(t));
  check('About: approved copy present verbatim', missing.length === 0, missing.join(' | '));
  check('About: no invented credentials (years / win rate / awards)', !/\d+\+? years|win rate|award|certified/i.test(about), '');
  check('About: Explore Gold & Crypto Offers CTA', (await page.locator('.acomm a', { hasText: 'Explore Gold & Crypto Offers' }).count()) === 1);
  check('About: community CTA to Telegram', /t\.me\/addlist\//.test((await page.locator('.acomm .btn', { hasText: 'Telegram' }).getAttribute('href')) ?? ''));
  await page.goto(`${base}/contact`, { waitUntil: 'networkidle' });
  check('Contact: no "Good to know" FAQ (page or structured data)', (await page.locator('.faq__item').count()) === 0 && !/Good to know|FAQPage/i.test(await page.content()) && (await page.locator('.way').count()) === 5 && (await page.locator('form[data-form=contact]').count()) === 1);
  await page.goto(`${base}/offers`, { waitUntil: 'networkidle' });
  const op = await page.locator('[data-group="current"] [data-campaign] .poster img').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return `${e.getAttribute('src')}@${(r.width / r.height).toFixed(2)}`; }));
  check('Offers: five poster campaigns, each whole and square', op.length === 5 && new Set(op).size === 5 && op.every((s) => s.endsWith('@1.00')), op.join());
  const oo = await page.locator('[data-group="current"] [data-campaign]').evaluateAll((els) => els.map((e) => e.dataset.partner));
  check('Offers: brand order', oo.join() === 'coinswitch,elefin,shark-exchange,upstox,lemonn,ind', oo.join());
  check('Offers: every offer explains how to qualify', (await page.locator('.campaign__how').count()) === 6);
  check('Offers: undated campaigns never claim "Live now"; empty groups hidden', !/live now|coming up|previous giveaways/i.test(await page.locator('main').innerText()));
  check('Offers: Upstox shows its logo, no invented poster', (await page.locator('#offer-upstox-first-trade .campaign__logo img').getAttribute('src')) === '/brands/upstox.png');
  await page.locator('[data-poster]').first().click();
  check('Offers: poster opens full size', (await page.locator('[data-media-modal][open] img').count()) === 1);
  await page.keyboard.press('Escape');
  await page.goto(`${base}/offers?offers=empty`, { waitUntil: 'networkidle' });
  check('Offers: empty state', await page.locator('[data-group-empty]').isVisible());
  await page.close();
}

/* 10a. Upcoming live board: frozen clock, visitor in New York (the board must still follow IST). 2027-01-04 = Monday */
if (run(13)) for (const [name, at, phase, label, count] of [
  ['Mon morning', '2027-01-04T09:15:30+05:30', 'next', 'Next live · today', 'in 10h 44m 30s'],
  ['spec example (20h 42m 18s)', '2027-01-04T23:17:42+05:30', 'next', 'Next live · tomorrow', 'in 20h 42m 18s'],
  ['one second before start', '2027-01-05T19:59:59+05:30', 'next', 'Next live · today', 'in 1s'],
  ['exactly at start', '2027-01-05T20:00:00+05:30', 'live', 'Live now', 'LIVE'],
  ['last second', '2027-01-05T22:29:59+05:30', 'live', 'Live now', 'LIVE'],
  ['exactly at end', '2027-01-05T22:30:00+05:30', 'next', 'Next live · tomorrow', 'in 21h 30m 00s'],
  ['Fri after the session', '2027-01-08T22:30:00+05:30', 'next', 'Next live', 'in 2d 21h 30m 00s'],
  ['Sat 9 PM (no weekend session)', '2027-01-09T21:00:00+05:30', 'next', 'Next live', 'in 1d 23h 00m 00s'],
  ['Sun 11 PM', '2027-01-10T23:00:00+05:30', 'next', 'Next live · tomorrow', 'in 21h 00m 00s'],
  ['Mon 00:30 IST (still Sunday in New York)', '2027-01-11T00:30:00+05:30', 'next', 'Next live · today', 'in 19h 30m 00s'],
]) {
  const page = await newPage({ timezoneId: 'America/New_York' });
  await page.clock.setFixedTime(new Date(at));
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForSelector('[data-board][data-phase]');
  const b = await page.evaluate(() => ({ phase: document.querySelector('[data-board]').dataset.phase, label: document.querySelector('[data-board-label]').textContent, count: document.querySelector('[data-board-count]').textContent }));
  check(`Board, ${name}`, b.phase === phase && b.label === label && b.count === count, JSON.stringify(b));
  await page.close();
}
if (run(14)) {
  const page = await newPage({ timezoneId: 'America/New_York' });
  await page.clock.install({ time: new Date('2027-01-05T19:59:50+05:30') });
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForSelector('[data-board][data-phase]');
  await page.clock.pauseAt(new Date('2027-01-05T19:59:55.500+05:30'));
  const seen = [];
  for (let i = 0; i < 6; i++) { seen.push(await page.locator('[data-board-count]').textContent()); await page.clock.runFor(1000); }
  check('Board: ticks every second, then flips to LIVE on its own', seen.join('|') === 'in 5s|in 4s|in 3s|in 2s|in 1s|LIVE', seen.join('|'));
  const hero = await page.locator('.hero').innerText();
  check('Board: titled Upcoming live; old labels and disclaimer gone', /upcoming live/i.test(hero) && !/session board|next session|published schedule|check youtube/i.test(hero));
  await page.close();
}

/* 10. Removed terminology: raw HTML of every page */
if (run(15)) for (const path of ['/', '/offers', '/about', '/contact', '/partners/elefin', '/partners/shark-exchange', '/partners/coinswitch', '/partners/upstox', '/partners/lemonn', '/partners/ind', '/privacy-policy', '/terms-and-conditions', '/disclosures', '/404', '/site.webmanifest', '/sitemap.xml', '/robots.txt']) {
  const html = await (await fetch(`${base}${path}`)).text();
  check(`${path}: no "forex" anywhere in the source`, html.length > 0 && !/forex/i.test(html));
}

/* 10b. Brand assets, terminology, typography (latest revision) */
if (run(16)) {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  for (const path of ['/', '/about', '/partners/coinswitch', '/contact', '/offers']) {
    await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
    const txt = await page.locator('body').innerText();
    const meta = await page.evaluate(() => [...document.querySelectorAll('meta[content]')].map((m) => m.content).join(' ') + ' ' + document.title);
    check(`${path}: no "Cryptocurrency" in visible copy or metadata`, !/cryptocurrenc/i.test(txt + meta));
    check(`${path}: no "Logo TBC" placeholder`, !/logo tbc/i.test(txt));
  }
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  const hl = page.locator('.site-header .logo__img').first();
  check('Header: official Trade with Ankit logo (proportions kept)', /\/brand\/tradewithankit-logo-\d+\.webp/.test((await hl.evaluate((i) => i.currentSrc)) ?? '') && Math.abs((await hl.evaluate((i) => i.getBoundingClientRect().width / i.getBoundingClientRect().height)) - 327 / 128) < 0.05);
  check('Footer: official Trade with Ankit logo', (await page.locator('footer .logo__img').count()) === 1);
  const cs = page.locator('#gold-crypto-offers .oc--coinswitch .blogo img');
  check('CoinSwitch card: supplied official logo', (await cs.getAttribute('src')) === '/brands/coinswitch.png');
  const fonts = await page.evaluate(() => ['h1', '#gold-crypto-offers h3', '.community h2', '.oc__benefit'].map((s) => { const cs = getComputedStyle(document.querySelector(s)); return `${cs.fontFamily.split(',')[0]}|${cs.fontWeight}|${cs.fontStyle}`; }));
  check('Typography: headings in the sans (Manrope), medium/semibold, no italics, no serif', fonts.every((f) => /Manrope/.test(f) && /\|(500|600)\|normal/.test(f)), fonts.join(' · '));
  await page.goto(`${base}/partners/coinswitch`, { waitUntil: 'networkidle' });
  check('CoinSwitch page: supplied official logo in the hero', (await page.locator('.phero .blogo img').getAttribute('src')) === '/brands/coinswitch.png');
  await page.close();
}

/* 10. No email address anywhere (client instruction) — raw HTML of every page */
if (run(17)) {
  const ctx = await browser.newContext();
  const routes = ['/', '/offers', '/about', '/contact', '/partners/elefin', '/partners/shark-exchange', '/partners/coinswitch', '/partners/upstox', '/partners/lemonn', '/partners/ind', '/privacy-policy', '/terms-and-conditions', '/disclosures', '/404'];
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
