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

export interface PosterAsset extends ImageAsset {
  srcset?: string;
  /** Describes the artwork, including the text printed on it. */
  alt: string;
  /** A button painted into the artwork, in % of the poster: that area opens the account link. */
  hotspot?: { left: number; top: number; width: number; height: number };
}

/** Client-supplied square artwork (originals in /brand-source; WebP copies via `npm run brand`, never cropped). */
const poster = (slug: PartnerSlug, name: string, alt: string): PosterAsset => ({
  src: `/posters/${slug}-poster.webp`,
  srcset: `/posters/${slug}-poster-640.webp 640w, /posters/${slug}-poster.webp 1254w`,
  final: `/posters/${slug}-poster.webp`,
  width: 1254,
  height: 1254,
  placeholder: false,
  note: `${name} campaign poster`,
  alt,
});

/** Official campaign posters, supplied by the client (1:1). */
export const POSTERS: Record<PartnerSlug, PosterAsset | null> = {
  /**
   * TODO(client): Upstox poster. When it arrives: save it as brand-source/poster-upstox.png, add 'upstox' to the poster
   * list in scripts/brand-assets.mjs, run `npm run brand`, then replace null with poster('upstox', 'Upstox', '<what it says>').
   */
  upstox: null,
  elefin: {
    ...poster('elefin', 'ELEFIN', 'ELEFIN poster: MBL Gold & BTC VIP Club, ₹0 instead of ₹25,000 a year. Open an account using our link, deposit at least $50 and send your registered email to @MBLGoldBot on Telegram. Partner code MBL.'),
    hotspot: { left: 4.5, top: 84.1, width: 90.9, height: 12.5 },
  },
  'shark-exchange': poster('shark-exchange', 'SHARK Exchange', 'SHARK Exchange poster: unlock the Crypto Trading VIP Club. Sign up using our link and complete your first trade. Referral code MBL.'),
  coinswitch: poster('coinswitch', 'CoinSwitch', 'Trade with Ankit and CoinSwitch poster: 1 trade, 3 free benefits — Gold & Crypto Trading Course, US Stocks VIP Club and MRR Indicator. Sign up using our link, complete KYC and place your first trade.'),
  lemonn: poster('lemonn', 'LEMONN', 'LEMONN poster: Pro Intraday Trading Course, MRR Indicator and VIP Trading Club free, total value ₹1,26,999. Open an account via our link, complete KYC and place your first F&O trade.'),
  ind: poster('ind', 'INDmoney', 'INDmoney poster: Pro Intraday Trading Course, MRR Indicator and VIP Trading Club free, total value ₹1,26,999. Open an account via our link, complete KYC and place your first F&O trade.'),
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
  // Client-supplied portrait ("ankit new.png", Dec 2026), WebP (npm run brand), cropped head to abdomen so the hands are
  // out of frame (crop box in scripts/brand-assets.mjs). Used on the About page only —
  // the homepage hero deliberately has no photo (master brief, Part J.4).
  src: '/founder/ankit.webp',
  final: '/founder/ankit.webp',
  width: 784,
  height: 980,
  placeholder: false,
  note: 'Portrait of Ankit Jain, 4:5. Smaller variant: /founder/ankit-480.webp.',
};

/**
 * Brand logos already in /public/brands come from the MBL website. Replace them with the
 * client-supplied files (same names) when they arrive. Missing ones are listed here.
 */
export const BRAND_LOGO_TODO: { slug: PartnerSlug; final: string; note: string }[] = [
  { slug: 'coinswitch', final: '/brands/coinswitch.svg', note: 'CoinSwitch logo (SVG, or PNG on transparent background). Then add it to BRAND_LOGOS in brands.ts.' },
  { slug: 'lemonn', final: '/brands/lemonn.png', note: 'Complete LEMONN logo — the current file is cropped, so only its fruit mark is used.' },
];
