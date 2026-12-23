/**
 * ─────────────────────────────────────────────────────────────
 *  CLIENT ASSETS — one list of every image the client supplies.
 * ─────────────────────────────────────────────────────────────
 * While `placeholder: true`, the site shows a generated placeholder file (clearly labelled
 * "PLACEHOLDER", correct size and ratio) or a text fallback — never a stock photo.
 *
 * To replace a placeholder:
 *   1. Put the final file in /public at the `final` path below (same size/ratio).
 *   2. Set `src` to that path and `placeholder` to false.
 * Regenerate the placeholder files any time with:  npm run placeholders
 */
import type { PartnerSlug } from './partners';

export interface ImageAsset {
  /** What is currently served (placeholder file, final file, or null = text fallback). */
  src: string | null;
  /** Where the final, client-supplied file should go. */
  final: string;
  width: number;
  height: number;
  placeholder: boolean;
  note: string;
}

const poster = (slug: PartnerSlug, name: string, width: number, height: number): ImageAsset => ({
  src: `/posters/${slug}-poster-placeholder.svg`,
  final: `/posters/${slug}-poster.webp`,
  width,
  height,
  placeholder: true,
  note: `${name} campaign poster`,
});

/** Campaign posters — ratios follow the existing MBL brand pages (IND Money is landscape). */
export const POSTERS: Record<PartnerSlug, ImageAsset> = {
  elefin: poster('elefin', 'ELEFIN', 1080, 1350),
  'shark-exchange': poster('shark-exchange', 'SHARK EXCHANGE', 1080, 1350),
  coinswitch: poster('coinswitch', 'COINSWITCH', 1920, 1080),
  lemonn: poster('lemonn', 'LEMONN', 1080, 1350),
  ind: poster('ind', 'IND Money', 1920, 1080),
};

/**
 * Official Trade with Ankit logo (client-supplied “Trade With Ankit: Bullish Market Logo”, transparent PNG).
 * Original kept in /brand-source; web copies are trimmed + resized only (npm run brand), never redrawn.
 * `width`/`height` = intrinsic ratio of the web copies; `srcset` lists the files by height.
 */
export const SITE_LOGO: ImageAsset & { srcset: { src: string; h: number }[] } = {
  src: '/brand/tradewithankit-logo-128.webp',
  final: '/brand/tradewithankit-logo-128.webp',
  width: 327,
  height: 128,
  placeholder: false,
  note: 'Trade with Ankit official logo — supplied by the client.',
  srcset: [
    { src: '/brand/tradewithankit-logo-64.webp', h: 64 },
    { src: '/brand/tradewithankit-logo-128.webp', h: 128 },
    { src: '/brand/tradewithankit-logo-192.webp', h: 192 },
  ],
};

/** Ankit's photograph. Until supplied, a monogram card (“AJ · Photo to be supplied”) is shown. */
export const FOUNDER_PHOTO: ImageAsset = {
  // Client-supplied portrait ("Natural low-light portrait.png"), resized to WebP. Used on the About page only —
  // the homepage hero deliberately has no photo (master brief, Part J.4).
  src: '/founder/ankit.webp',
  final: '/founder/ankit.webp',
  width: 800,
  height: 1200,
  placeholder: false,
  note: 'Portrait of Ankit Jain, 2:3. Smaller variant: /founder/ankit-480.webp.',
};

/**
 * Brand logos already in /public/brands come from the MBL website. Replace them with the
 * client-supplied files (same names) when they arrive. Missing ones are listed here.
 */
export const BRAND_LOGO_TODO: { slug: PartnerSlug; final: string; note: string }[] = [
  { slug: 'coinswitch', final: '/brands/coinswitch.svg', note: 'COINSWITCH logo (SVG, or PNG on transparent background). Then add it to BRAND_LOGOS in brands.ts.' },
  { slug: 'lemonn', final: '/brands/lemonn.png', note: 'Complete LEMONN logo — the current file is cropped, so only its fruit mark is used.' },
];
