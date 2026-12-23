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

/** Official Trade with Ankit logo. Until supplied, an interim text logo is drawn in Logo.astro. */
export const SITE_LOGO: ImageAsset = {
  src: null,
  final: '/brand/tradewithankit-logo.svg',
  width: 640,
  height: 160,
  placeholder: true,
  note: 'Trade with Ankit official logo — horizontal, for dark backgrounds (SVG preferred, or PNG ≥ 640×160 on transparent).',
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
