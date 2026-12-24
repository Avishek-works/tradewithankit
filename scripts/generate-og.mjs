/**
 * Generates Open Graph images (1200×630) from HTML using the brand font and the official logo. Re-run after changing brand names/headlines: npm run og
 * Reads the brand name from src/config/founder.ts so the Srujan site regenerates its own.
 */
import { chromium } from 'playwright-core';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = process.cwd();
const founderSrc = readFileSync(path.join(root, 'src/config/founder.ts'), 'utf8');
const pick = (k) => founderSrc.match(new RegExp(`${k}: '([^']+)'`))?.[1] ?? '';
const brand = pick('brand');
const prefix = pick('brandPrefix');
const first = pick('firstName');
const handle = pick('handle');

const font = (p) => pathToFileURL(path.join(root, 'node_modules', p)).href;
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => existsSync(p));

const css = `
@font-face{font-family:'MR';src:url('${font('@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2')}');font-weight:200 800}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#111;color:#F3F0E8;font-family:MR;overflow:hidden;position:relative}
.grid{position:absolute;inset:0;background-image:linear-gradient(to right,rgba(243,240,232,.045) 1px,transparent 1px);background-size:150px 100%}
.glow{position:absolute;inset:0;background:radial-gradient(45% 70% at 88% 12%,rgba(203,180,119,.18),transparent 70%)}
.top{position:absolute;left:72px;top:48px;display:flex;align-items:center;gap:18px}
.pre{font-weight:600;font-size:15px;letter-spacing:.24em;text-transform:uppercase;color:#A8A8A8}
.name{font-weight:800;font-size:34px;line-height:1.05}
.eyebrow{position:absolute;left:72px;top:205px;font-weight:700;font-size:22px;letter-spacing:.12em;text-transform:uppercase;color:#D9C79A}
h1{position:absolute;left:72px;top:245px;width:960px;font-weight:700;font-size:76px;line-height:1.05;letter-spacing:-.025em}
h1 em{font-style:normal;background:linear-gradient(135deg,#e6d6a8,#cbb477 45%,#a88f55);-webkit-background-clip:text;color:transparent}
.foot{position:absolute;left:72px;right:72px;bottom:56px;display:flex;justify-content:space-between;font-weight:700;font-size:20px;letter-spacing:.02em;color:#A8A8A8;border-top:1px solid rgba(203,180,119,.35);padding-top:18px}
svg.chart{position:absolute;left:0;right:0;bottom:105px;width:100%;height:170px}
`;
const mark = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 40 40"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9dbb0"/><stop offset=".5" stop-color="#cbb477"/><stop offset="1" stop-color="#9f874f"/></linearGradient></defs><rect x=".75" y=".75" width="38.5" height="38.5" rx="9" fill="#171717" stroke="url(#g)" stroke-opacity=".7" stroke-width="1.2"/><g stroke="url(#g)" stroke-width="1.3" stroke-linecap="round"><line x1="12" y1="19.5" x2="12" y2="31"/><line x1="20" y1="13.5" x2="20" y2="27.5"/><line x1="28" y1="8" x2="28" y2="22.5"/></g><g fill="url(#g)"><rect x="9.6" y="22" width="4.8" height="7" rx="1"/><rect x="17.6" y="16" width="4.8" height="8.5" rx="1"/><rect x="25.6" y="10.5" width="4.8" height="9.5" rx="1"/></g></svg>`;
// Official logo (client-supplied; web copy made by `npm run brand`). Falls back to the interim mark.
const logoFile = path.join(root, 'public/brand/tradewithankit-logo-192.webp');
const logoTag = existsSync(logoFile)
  ? `<img src="${pathToFileURL(logoFile).href}" style="height:104px;width:auto;display:block;margin-left:-6px" alt="">`
  : `${mark(60)}<div><div class="pre">${prefix}</div><div class="name">${first}</div></div>`;
const chart = `<svg class="chart" viewBox="0 0 1200 170" preserveAspectRatio="none"><line x1="0" y1="80" x2="1200" y2="80" stroke="rgba(243,240,232,.18)" stroke-dasharray="3 6"/><polyline fill="none" stroke="#CBB477" stroke-opacity=".75" stroke-width="1.6" points="0,130 60,112 110,124 170,100 230,118 290,95 350,120 410,104 470,126 530,98 590,112 650,92 710,116 770,100 830,88 860,60 900,70 950,40 1000,52 1060,22 1120,30 1200,8"/></svg>`;

const pages = [
  { file: 'default', eyebrow: 'Live in Hindi · Mon–Fri · 8:00–10:30 PM IST', title: 'Gold &amp; Crypto <em>Live Trading</em>', foot: [handle, 'Offers · Live · Community'] },
  { file: 'elefin', eyebrow: 'Gold & Crypto · ELEFIN', title: 'Explore a world <em>beyond the markets.</em>', foot: ['Gold · BTC · VIP Club', 'Risk & terms apply'] },
  { file: 'shark-exchange', eyebrow: 'Gold & Crypto · SHARK Exchange', title: 'Make your <em>first move.</em>', foot: ['First-trade benefits', 'Risk & terms apply'] },
  { file: 'coinswitch', eyebrow: 'Crypto · CoinSwitch', title: '1 trade. <em>3 free benefits.</em>', foot: ['Course · VIP Club · Indicator', 'Risk & terms apply'] },
  { file: 'upstox', eyebrow: 'Indian Markets · Upstox', title: 'Open. Trade. <em>Unlock.</em>', foot: ['Community benefits', 'Terms apply'] },
  { file: 'lemonn', eyebrow: 'Indian Markets · LEMONN', title: 'Make your next market move <em>count.</em>', foot: ['Offers · VIP Trading Club', 'Terms apply'] },
  { file: 'ind', eyebrow: 'Indian Markets · INDmoney', title: 'Open your account. <em>Claim your benefits.</em>', foot: ['Community benefits', 'Terms apply'] },
  { file: 'offers', eyebrow: 'Offers & Giveaways', title: 'Current offers & <em>giveaways.</em>', foot: ['Current offers · Past giveaways', handle] },
  { file: 'about', eyebrow: 'About', title: `The person behind <em>${brand}.</em>`, foot: ['The journey · The community', handle] },
  { file: 'contact', eyebrow: 'Contact', title: 'Get in <em>touch.</em>', foot: ['WhatsApp · Telegram · YouTube', handle] },
];

await mkdir('public/og', { recursive: true });
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
mkdirSync('qa-output', { recursive: true });
for (const p of pages) {
  const tmp = path.join(root, 'qa-output', 'og-tmp.html');
  writeFileSync(
    tmp,
    `<html><head><style>${css}</style></head><body><div class="grid"></div><div class="glow"></div>${chart}
    <div class="top">${logoTag}</div>
    <div class="eyebrow">${p.eyebrow}</div><h1>${p.title}</h1>
    <div class="foot"><span>${p.foot[0]}</span><span>${p.foot[1]}</span></div></body></html>`,
  );
  await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/og/${p.file}.png` });
  console.log('og', p.file);
}

// App icons are made from the official emblem by scripts/brand-assets.mjs (npm run brand).
await browser.close();
