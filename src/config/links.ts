/**
 * ─────────────────────────────────────────────────────────────
 *  CENTRAL LINK REGISTRY — edit links here and nowhere else.
 * ─────────────────────────────────────────────────────────────
 * Rule: never invent a destination. A link set to `null` renders as a clearly-marked
 * "link pending" control that shows a polite notice instead of navigating anywhere.
 * Fill in the real URL and it goes live everywhere.
 *
 * "Inherited from MBL" = the value configured on the Market Breakout Live website, reused
 * here because the brief asks for the existing integrations. Client to confirm each one is
 * correct for Trade with Ankit (or supply a Trade with Ankit–specific link).
 */

export type LinkValue = string | null;

/** TODO(client): the Trade with Ankit YouTube channel URL, e.g. https://www.youtube.com/@<handle> */
const YOUTUBE = null as LinkValue;

export const LINKS = {
  youtube: YOUTUBE,
  /** YouTube redirects /live to the channel's current live stream (or the channel when offline). */
  youtubeLive: YOUTUBE ? `${YOUTUBE}/live` : null,
  youtubeSubscribe: YOUTUBE ? `${YOUTUBE}?sub_confirmation=1` : null,
  youtubeVideos: YOUTUBE ? `${YOUTUBE}/videos` : null,

  /** Free Telegram community. Inherited from MBL — client to confirm or replace. */
  telegram: 'https://t.me/addlist/P5KUfoiTKA44MDI9' as LinkValue,
  /** Pro Intraday Course (LEMONN step 3). Inherited from MBL, as the brief requires. */
  proCourse: 'https://mbl-trading-course.vercel.app/' as LinkValue,
  /** MBL VIP Trading Club (LEMONN step 2). Link given in the brief. */
  vipClub: 'https://mbl-trading-club.vercel.app/' as LinkValue,
  /** Telegram claim process for ELEFIN Gold & BTC VIP benefits. Inherited from MBL, as the brief requires. */
  telegramClaims: 'https://t.me/MBLGoldBot' as LinkValue,

  /** Other socials — shown only once a real URL is supplied. TODO(client). */
  instagram: null as LinkValue,
  x: null as LinkValue,
  facebook: null as LinkValue,
  linkedin: null as LinkValue,
} as const;

/** Support email — shown only when supplied. TODO(client). */
export const EMAIL: LinkValue = null;

/**
 * WhatsApp. Number in international format WITHOUT "+" or spaces, e.g. "919800000000".
 * Inherited from MBL — client to confirm the number for Trade with Ankit.
 */
export const WHATSAPP = {
  number: '917620843618' as string | null,
  defaultMessage: 'Hi, I have a question (via the Trade with Ankit website).',
};

/**
 * Partner destinations. Use the exact tracked/affiliate URLs supplied by each brand.
 * LEMONN, IND Money, ELEFIN and SHARK EXCHANGE are inherited from MBL (as the brief requires).
 * TODO(client): confirm whether Trade with Ankit has its own referral codes; supply COINSWITCH.
 */
export const PARTNER_LINKS: Record<string, { accountOpen: LinkValue; terms: LinkValue; website: LinkValue }> = {
  elefin: { accountOpen: 'https://partners.elefin.com/go/mbl', terms: null, website: null },
  'shark-exchange': { accountOpen: 'https://sharkexchange.in/referral?code=MBL', terms: null, website: null },
  coinswitch: { accountOpen: null, terms: null, website: null },
  lemonn: { accountOpen: 'https://lemonn.co.in/affiliate-deeplink?data=um2yb4', terms: null, website: null },
  ind: { accountOpen: 'https://indmoney.onelink.me/RmHC/8hntpyma', terms: null, website: null },
};

export function whatsappHref(message?: string): LinkValue {
  if (!WHATSAPP.number) return null;
  const text = encodeURIComponent(message ?? WHATSAPP.defaultMessage);
  return `https://wa.me/${WHATSAPP.number}?text=${text}`;
}

export function mailHref(): LinkValue {
  return EMAIL ? `mailto:${EMAIL}` : null;
}

/** Social channels to display (only those with a real URL). */
export function confirmedSocials() {
  const all = [
    { id: 'youtube', label: 'YouTube', href: LINKS.youtube },
    { id: 'telegram', label: 'Telegram', href: LINKS.telegram },
    { id: 'instagram', label: 'Instagram', href: LINKS.instagram },
    { id: 'x', label: 'X', href: LINKS.x },
    { id: 'facebook', label: 'Facebook', href: LINKS.facebook },
    { id: 'linkedin', label: 'LinkedIn', href: LINKS.linkedin },
  ];
  return all.filter((s) => !!s.href) as { id: string; label: string; href: string }[];
}
