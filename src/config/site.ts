/** Global brand + site settings. Personal details come from founder.ts. */
import { FOUNDER } from './founder';
import type { PartnerSlug } from './partners';

export const SITE = {
  name: FOUNDER.brand,
  shortName: FOUNDER.brand,
  handle: FOUNDER.handle,
  /** Default meta description (≈150 chars). */
  description: `${FOUNDER.brand} — gold & crypto live trading in Hindi with ${FOUNDER.name}. Platform benefits, live sessions (${FOUNDER.schedule.short}) and a free trading community.`,
  locale: 'en_IN',
  lang: 'en-IN',
  themeColor: '#111111',
  /** Default social sharing image (1200×630) in /public. */
  ogImage: '/og/default.png',
  /** localStorage namespace (cookie choice, last market prices). */
  storageKey: 'twa',
  /** Form reference prefix, e.g. TWA-CSW-7K2M9Q. */
  refPrefix: 'TWA',
  /**
   * Draft markers: highlights placeholder content ([[TBC]] text, image slots, pending links)
   * so the client can see exactly what still needs confirming. Set to false once all content is final.
   */
  showDraftMarkers: true,
  founders: [FOUNDER.name],
  year: new Date().getFullYear(),
};

/** Single source for support hours — used on Contact, Footer and brand FAQs. */
export const SUPPORT_HOURS = 'Monday – Friday, 9 AM – 9 PM IST';

/**
 * Public support email. Shown on the Contact page and in the footer as soon as it is set.
 * TODO(client): supply a working, monitored address. null = nothing is shown (never publish a guess).
 */
export const SUPPORT_EMAIL: string | null = null;

export type NavItem = {
  label: string;
  href: string;
  /** Mark the item active for these path prefixes (in addition to an exact match). */
  match?: string[];
  /** Brand pages shown in a dropdown / submenu under this item (partner slugs). */
  brands?: PartnerSlug[];
};

/** Primary navigation — kept short on purpose. Gold & Crypto comes first: it is the focus of this site. */
export const NAV: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Contest & Giveaways', href: '/offers' },
  {
    label: 'Gold & Crypto',
    href: '/#gold-crypto',
    match: ['/partners/coinswitch', '/partners/elefin', '/partners/shark-exchange'],
    brands: ['coinswitch', 'elefin', 'shark-exchange'],
  },
  { label: 'Indian Markets', href: '/#indian-markets', match: ['/partners/upstox', '/partners/lemonn', '/partners/ind'], brands: ['upstox', 'lemonn', 'ind'] },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

/** Where "Explore offers" and the fixed "Get Free VIP Access" bar lead: the brand offers, where VIP access is unlocked. */
export const AVAIL_OFFERS_HREF = '/#gold-crypto';

export const LEGAL_NAV = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms-and-conditions' },
  { label: 'Disclosures', href: '/disclosures' },
];
