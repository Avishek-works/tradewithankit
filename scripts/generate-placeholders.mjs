/**
 * Generates the clearly-labelled placeholder poster files listed in src/config/assets.ts.
 * Each file has the exact pixel size and ratio the final artwork should have, and says
 * where the final file goes. No stock imagery.
 *   npm run placeholders
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const POSTERS = [
  { slug: 'elefin', name: 'ELEFIN', w: 1080, h: 1350 },
  { slug: 'shark-exchange', name: 'SHARK EXCHANGE', w: 1080, h: 1350 },
  { slug: 'coinswitch', name: 'COINSWITCH', w: 1920, h: 1080 },
  { slug: 'lemonn', name: 'LEMONN', w: 1080, h: 1350 },
  { slug: 'ind', name: 'IND Money', w: 1920, h: 1080 },
];

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function poster({ slug, name, w, h }) {
  const g = gcd(w, h);
  const ratio = `${w / g}:${h / g}`;
  const u = Math.min(w, h) / 100; // layout unit
  const pad = 7 * u;
  // A quiet rising line, drawn across the lower half.
  const pts = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const x = pad + ((w - 2 * pad) * i) / n;
    const wobble = Math.sin(i * 1.7 + slug.length) * 0.05;
    const y = h * (0.82 - 0.3 * (i / n) + wobble);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const grid = [];
  for (let x = pad; x <= w - pad + 1; x += (w - 2 * pad) / 8) grid.push(`<line x1="${x.toFixed(1)}" y1="${pad}" x2="${x.toFixed(1)}" y2="${h - pad}"/>`);
  for (let y = pad; y <= h - pad + 1; y += (h - 2 * pad) / 8) grid.push(`<line x1="${pad}" y1="${y.toFixed(1)}" x2="${w - pad}" y2="${y.toFixed(1)}"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(name)} campaign poster placeholder">
  <rect width="${w}" height="${h}" fill="#191919"/>
  <rect x="${pad / 2}" y="${pad / 2}" width="${w - pad}" height="${h - pad}" fill="none" stroke="#cbb477" stroke-opacity="0.45" stroke-width="${0.35 * u}" stroke-dasharray="${2 * u} ${1.4 * u}" rx="${2 * u}"/>
  <g stroke="#f3f0e8" stroke-opacity="0.05" stroke-width="${0.15 * u}">${grid.join('')}</g>
  <polyline points="${pts.join(' ')}" fill="none" stroke="#cbb477" stroke-opacity="0.35" stroke-width="${0.6 * u}" stroke-linejoin="round"/>
  <g font-family="Manrope, 'Segoe UI', Arial, sans-serif" fill="#f3f0e8">
    <text x="${pad}" y="${pad + 4.5 * u}" font-size="${3.4 * u}" font-weight="700" letter-spacing="${0.4 * u}" fill="#cbb477">PLACEHOLDER</text>
    <text x="${w - pad}" y="${pad + 4.5 * u}" font-size="${3 * u}" text-anchor="end" fill="#a8a8a8">${w} × ${h} px · ${ratio}</text>
    <text x="${pad}" y="${h * 0.42}" font-size="${9 * u}" font-weight="700">${esc(name)}</text>
    <text x="${pad}" y="${h * 0.42 + 7 * u}" font-size="${4.6 * u}" fill="#a8a8a8">Campaign poster — to be supplied</text>
    <text x="${pad}" y="${h - pad - 2 * u}" font-size="${2.8 * u}" fill="#a8a8a8">Replace with /public/posters/${slug}-poster.webp · see src/config/assets.ts</text>
  </g>
</svg>
`;
}

mkdirSync('public/posters', { recursive: true });
for (const p of POSTERS) {
  const file = `public/posters/${p.slug}-poster-placeholder.svg`;
  writeFileSync(file, poster(p));
  console.log('wrote', file);
}
