/**
 * ─────────────────────────────────────────────────────────────
 *  CENTRAL LINK REGISTRY — edit links here and nowhere else.
 * ─────────────────────────────────────────────────────────────
 * Rule: never invent a destination. A link set to `null` renders as a clearly-marked
 * "link pending" control that shows a polite notice instead of navigating anywhere.
 * Fill in the real URL and it goes live everywhere.
 *
 * "Confirmed" = supplied by the client for Trade with Ankit.
 * "From MBL"  = the value configured on the Market Breakout Live website, reused because the
 *               brand pages must follow the existing MBL flows (client to confirm before launch).
 *
 * No email address is displayed on this website (client instruction) — do not add one.
 */

export type LinkValue = string | null;

/** Confirmed: Trade with Ankit YouTube channel. */
const YOUTUBE = 'https://www.youtube.com/@TradingwithAnkitYT' as LinkValue;
/** Public channel ID of the same channel (enables the “latest video” card via YouTube's public RSS feed). */
export const YOUTUBE_CHANNEL_ID = 'UCaARIyBLhmudtWaETJJLBgw';

export const LINKS = {
  youtube: YOUTUBE,
  /** YouTube redirects /live to the channel's current live stream (or the channel when offline). */
  youtubeLive: YOUTUBE ? `${YOUTUBE}/live` : null,
  youtubeSubscribe: YOUTUBE ? `${YOUTUBE}?sub_confirmation=1` : null,
  youtubeVideos: YOUTUBE ? `${YOUTUBE}/videos` : null,

  /** Confirmed: Trade with Ankit Telegram channel. */
  telegramChannel: 'https://t.me/tradewankit' as LinkValue,
  /** Confirmed: free Telegram community (folder of community chats). Used by every "Join Telegram" button. */
  telegram: 'https://t.me/addlist/P5KUfoiTKA44MDI9' as LinkValue,
  /** From MBL — Pro Intraday Course (LEMONN step 3). */
  proCourse: 'https://mbl-trading-course.vercel.app/' as LinkValue,
  /** From MBL — VIP Trading Club page. Not used now: like MBL, LEMONN step 3 opens the Telegram community. */
  vipClub: 'https://mbl-trading-club.vercel.app/' as LinkValue,
  /** From MBL — Telegram claim process for ELEFIN Gold & BTC VIP benefits. */
  telegramClaims: 'https://t.me/MBLGoldBot' as LinkValue,

  /** Confirmed: Instagram. */
  instagram: 'https://www.instagram.com/ankit_jain__aj/' as LinkValue,
  /** Other socials — shown only once a real URL is supplied. TODO(client). */
  x: null as LinkValue,
  facebook: null as LinkValue,
  linkedin: null as LinkValue,
} as const;

/**
 * WhatsApp support. Number in international format WITHOUT "+" or spaces, e.g. "919800000000".
 * From MBL — the MBL brand-page FAQs and claim help route support queries here.
 * TODO(client): confirm this number for Trade with Ankit, or set to null to hide WhatsApp.
 */
export const WHATSAPP = {
  number: '917620843618' as string | null,
  defaultMessage: 'Hi, I have a question (via the Trade with Ankit website).',
};

/**
 * Partner destinations. Use the exact tracked/affiliate URLs supplied by each brand.
 * Upstox, LEMONN, INDmoney, ELEFIN and SHARK Exchange: from MBL (the brand pages follow the MBL flows).
 * TODO(client): CoinSwitch account-opening URL.
 */
export const PARTNER_LINKS: Record<string, { accountOpen: LinkValue; terms: LinkValue; website: LinkValue }> = {
  elefin: { accountOpen: 'https://partners.elefin.com/go/mbl', terms: null, website: null },
  'shark-exchange': { accountOpen: 'https://sharkexchange.in/referral?code=MBL', terms: null, website: null },
  coinswitch: { accountOpen: null, terms: null, website: null },
  // Supplied by the client; resolves to upstox.com with Ankit's campaign tag.
  upstox: { accountOpen: 'https://infperf.onelink.me/1W2f/98nws57q', terms: null, website: null },
  lemonn: { accountOpen: 'https://lemonn.co.in/affiliate-deeplink?data=um2yb4', terms: null, website: null },
  ind: { accountOpen: 'https://indmoney.onelink.me/RmHC/8hntpyma', terms: null, website: null },
};

export function whatsappHref(message?: string): LinkValue {
  if (!WHATSAPP.number) return null;
  const text = encodeURIComponent(message ?? WHATSAPP.defaultMessage);
  return `https://wa.me/${WHATSAPP.number}?text=${text}`;
}

/** Social channels to display (only those with a real URL). */
export function confirmedSocials() {
  const all = [
    { id: 'youtube', label: 'YouTube', href: LINKS.youtube },
    { id: 'telegram', label: 'Telegram', href: LINKS.telegramChannel },
    { id: 'instagram', label: 'Instagram', href: LINKS.instagram },
    { id: 'x', label: 'X', href: LINKS.x },
    { id: 'facebook', label: 'Facebook', href: LINKS.facebook },
    { id: 'linkedin', label: 'LinkedIn', href: LINKS.linkedin },
  ];
  return all.filter((s) => !!s.href) as { id: string; label: string; href: string }[];
}
