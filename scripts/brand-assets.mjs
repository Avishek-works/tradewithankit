/**
 * Web-ready copies of the client-supplied brand files in /brand-source (never redrawn):
 * only the empty padding is trimmed and the files are resized/compressed.
 *   npm run brand
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

mkdirSync('public/brand', { recursive: true });
mkdirSync('public/brands', { recursive: true });
mkdirSync('public/posters', { recursive: true });
mkdirSync('public/founder', { recursive: true });

/**
 * Bounding box of the artwork that is actually visible on a dark page: pixels that are both
 * opaque enough and bright enough. (The logo's dark outer glow disappears on #10100f anyway.)
 */
async function visibleBox(file, minAlpha = 90, minLuma = 48) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      if (data[i + 3] >= minAlpha && luma >= minLuma) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

// Trade with Ankit — horizontal logo on transparent background (glow kept).
{
  const src = 'brand-source/tradewithankit-logo.png';
  const box = await visibleBox(src);
  const pad = Math.round(box.height * 0.04);
  const meta = await sharp(src).metadata();
  const region = {
    left: Math.max(0, box.left - pad),
    top: Math.max(0, box.top - pad),
    width: Math.min(meta.width - Math.max(0, box.left - pad), box.width + pad * 2),
    height: Math.min(meta.height - Math.max(0, box.top - pad), box.height + pad * 2),
  };
  for (const h of [64, 128, 192]) {
    const out = `public/brand/tradewithankit-logo-${h}.webp`;
    const info = await sharp(src).extract(region).resize({ height: h }).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(out);
    console.log(out, info.width, info.height, info.size);
  }
}

// CoinSwitch — official dark-background wordmark tile; trim the white margin around the tile only.
{
  const src = 'brand-source/coinswitch-logo-dark.png';
  const info = await sharp(src).trim({ background: '#ffffff', threshold: 12 }).png({ compressionLevel: 9 }).toFile('public/brands/coinswitch.png');
  console.log('public/brands/coinswitch.png', info.width, info.height, info.size);
}

// Campaign posters (1:1), whole artwork, never cropped, and Ankit's portrait: WebP at full size + a small copy.
// The portrait is cropped 4:5 from head to abdomen; the box ends above the hands, which start at y ≈ 1103.
for (const [src, out, small, crop] of [
  ...['elefin', 'shark-exchange', 'coinswitch', 'lemonn', 'ind'].map((s) => [`poster-${s}`, `posters/${s}-poster`, 640]),
  ['ankit-portrait', 'founder/ankit', 480, { left: 120, top: 100, width: 784, height: 980 }],
]) {
  for (const [file, width] of [[`public/${out}.webp`, null], [`public/${out}-${small}.webp`, small]]) {
    const original = sharp(`brand-source/${src}.png`);
    const info = await (crop ? original.extract(crop) : original).resize(width ? { width } : {}).webp({ quality: 90, smartSubsample: true, effort: 6 }).toFile(file);
    console.log(file, info.width, info.height, info.size);
  }
}

// App icons — the official bull emblem (supplied on black), whole artwork fitted on its own black.
{
  const src = 'brand-source/tradewithankit-emblem.png';
  const art = await sharp(src).trim({ threshold: 24 }).toBuffer();
  for (const [name, size, pad] of [['favicon-32.png', 32, 0.02], ['favicon-48.png', 48, 0.03], ['apple-touch-icon.png', 180, 0.1], ['icon-192.png', 192, 0.1], ['icon-512.png', 512, 0.1]]) {
    const inner = Math.round(size * (1 - pad * 2));
    const fitted = await sharp(art).resize({ width: inner, height: inner, fit: 'contain', background: '#000000' }).toBuffer();
    const info = await sharp({ create: { width: size, height: size, channels: 3, background: '#000000' } })
      .composite([{ input: fitted, gravity: 'centre' }])
      .png({ compressionLevel: 9 })
      .toFile(`public/${name}`);
    console.log(`public/${name}`, info.width, info.height, info.size);
  }
}
