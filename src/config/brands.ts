/**
 * Official brand logo files (supplied by the client; see public/brands).
 * Never redraw a logo — replace the file here if a better asset arrives.
 *  mark     = icon only (shown with the brand name beside it)
 *  wordmark = logo already contains the name
 * A brand with no entry renders its name as text plus a visible "logo pending" marker.
 */
import type { PartnerSlug } from './partners';

export interface BrandLogoDef {
  src: string;
  width: number;
  height: number;
  kind: 'mark' | 'wordmark';
  /** Logo is supplied on its own coloured tile (kept as-is, corners rounded). */
  tile?: boolean;
  /** Relative height multiplier inside a logo box (wide wordmarks look better a bit smaller). */
  scale?: number;
  alt: string;
}

export const BRAND_LOGOS: Partial<Record<PartnerSlug, BrandLogoDef>> = {
  elefin: { src: '/brands/elefin.png', width: 411, height: 123, kind: 'wordmark', scale: 0.62, alt: 'ELEFIN logo' },
  'shark-exchange': { src: '/brands/shark-exchange.png', width: 720, height: 280, kind: 'wordmark', tile: true, alt: 'SHARK Exchange logo' },
  // Official CoinSwitch logo, client-supplied (dark-background wordmark tile; original in /brand-source).
  coinswitch: { src: '/brands/coinswitch.png', width: 200, height: 53, kind: 'wordmark', tile: true, alt: 'CoinSwitch logo' },
  // White-on-purple version from the official Upstox logo sheet (client link); trimmed only.
  upstox: { src: '/brands/upstox.png', width: 420, height: 160, kind: 'wordmark', tile: true, alt: 'Upstox logo' },
  // NOTE: the supplied LEMONN file is cropped (the "L" and last "n" are cut off), so only its
  // fruit mark is used. TODO(client): send the complete LEMONN logo.
  lemonn: { src: '/brands/lemonn-mark.png', width: 341, height: 420, kind: 'mark', alt: 'LEMONN logo' },
  ind: { src: '/brands/ind.svg', width: 159, height: 159, kind: 'mark', alt: 'INDmoney logo' },
};

/**
 * True when the logo box already shows the brand name — a wordmark, or the text fallback used
 * while a logo is missing — so a separate visible name can be hidden (kept for screen readers).
 */
export function logoShowsName(slug: PartnerSlug): boolean {
  const l = BRAND_LOGOS[slug];
  return !l || l.kind === 'wordmark';
}
