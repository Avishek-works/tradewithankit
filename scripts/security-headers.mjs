/**
 * Runs after `astro build`: adds security headers to every response in the Vercel output (.vercel/output/config.json).
 * The Content-Security-Policy lists a hash for each inline script found in the built pages, so nothing else can run.
 * If a page starts using a new outside service, add it below, then check with: npm run test:headers
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const out = '.vercel/output';
const pages = readdirSync(`${out}/static`, { recursive: true }).filter((f) => String(f).endsWith('.html'));
const hashes = new Set();
for (const p of pages) {
  const html = readFileSync(path.join(out, 'static', String(p)), 'utf8');
  for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=|application\/ld\+json/.test(attrs) || !code.trim()) continue;
    hashes.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
  }
}

const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].join(' ')} https://challenges.cloudflare.com https://www.googletagmanager.com`,
  // Inline style attributes set animation delays and brand colours across the site.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://i.ytimg.com https://*.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self' data:",
  "connect-src 'self' wss://data-stream.binance.vision https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
  'frame-src https://www.youtube-nocookie.com https://challenges.cloudflare.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const common = {
  'strict-transport-security': 'max-age=63072000',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'cross-origin-opener-policy': 'same-origin-allow-popups',
};

const file = `${out}/config.json`;
const config = JSON.parse(readFileSync(file, 'utf8'));
config.routes = [
  { src: '^/.*$', headers: common, continue: true },
  // API answers set their own, stricter policy (src/middleware.ts).
  { src: '^/(?!api/).*$', headers: { 'content-security-policy': csp }, continue: true },
  ...config.routes.filter((r) => !r.headers?.['x-frame-options'] && !r.headers?.['content-security-policy']),
];
writeFileSync(file, JSON.stringify(config, null, '\t'));
console.log(`security headers: ${pages.length} pages, ${hashes.size} inline script hashes`);
