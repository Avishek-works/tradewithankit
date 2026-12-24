/**
 * ─────────────────────────────────────────────────────────────
 *  CENTRAL LINK REGISTRY — edit links here and nowhere else.
 * ─────────────────────────────────────────────────────────────
 * Rule: never invent a destination. A link set to `null` renders as a clearly-marked
 * "link pending" control that shows a polite notice instead of navigating anywhere.
 * Fill in the real URL and it goes live everywhere.
 *
 * All destinations below were supplied by the client (December 2026 link audit) unless a comment says otherwise.
 * Use them exactly: they carry referral codes. `npm run links` checks every button on the site against this file.
 */

export type LinkValue = string | null;

/** Official YouTube channel: header LIVE button, "Watch live", social icon. */
const YOUTUBE = 'https://www.youtube.com/@MarketBreakoutLive' as LinkValue;
/**
 * Channel whose latest / live video the homepage player shows: Trade with Ankit's own channel (@TradingwithAnkitYT),
 * where the Gold & Crypto sessions in Hindi are published. Market Breakout Live's ID is UC-QD3_9rXE4PdauiKII3DLg.
 */
export const YOUTUBE_CHANNEL_ID = 'UCaARIyBLhmudtWaETJJLBgw';

export const LINKS = {
  youtube: YOUTUBE,
  /** Telegram channel (announcements): "Follow" and the Telegram social icon. */
  telegramChannel: 'https://t.me/marketbreakoutlive' as LinkValue,
  /** Free Telegram community (invite to its group chats): every "Join community" / "Join Telegram" button. */
  telegram: 'https://t.me/addlist/P5KUfoiTKA44MDI9' as LinkValue,
  /** Pro Intraday Course (LEMONN step 3). */
  proCourse: 'https://mbl-trading-course.vercel.app/' as LinkValue,
  /** VIP Trading Club (LEMONN step 3). */
  vipClub: 'https://mbl-trading-club.vercel.app/' as LinkValue,
  /** ELEFIN verification bot: users send it their registered email ID. */
  telegramClaims: 'https://t.me/MBLGoldBot' as LinkValue,

  /** Instagram (Ankit's own; not part of the December 2026 list, already live). */
  instagram: 'https://www.instagram.com/ankit_jain__aj/' as LinkValue,
  /** Other socials — shown only once a real URL is supplied. TODO(client). */
  x: null as LinkValue,
  facebook: null as LinkValue,
  linkedin: null as LinkValue,
} as const;

/** WhatsApp support: `number` in international format without "+", `display` as shown on the site. */
export const WHATSAPP = {
  number: '917620843618' as string | null,
  display: '7620843618',
};

/**
 * Partner destinations. Use the exact tracked/affiliate URLs supplied by each brand.
 * TODO(client): CoinSwitch account-opening URL. Until then its buttons say the link is coming soon.
 */
export const PARTNER_LINKS: Record<string, { accountOpen: LinkValue; terms: LinkValue; website: LinkValue }> = {
  elefin: { accountOpen: 'https://partners.elefin.com/go/mbl', terms: null, website: null },
  'shark-exchange': { accountOpen: 'https://sharkexchange.in/referral?code=MBL', terms: null, website: null },
  coinswitch: { accountOpen: null, terms: null, website: null },
  // Supplied earlier; opens Upstox's account page with Ankit's campaign tag (Influencerfno_AnkitJain).
  upstox: { accountOpen: 'https://infperf.onelink.me/1W2f/98nws57q', terms: null, website: null },
  lemonn: { accountOpen: 'https://lemonn.co.in/affiliate-deeplink?data=um2yb4', terms: null, website: null },
  ind: { accountOpen: 'https://indmoney.onelink.me/RmHC/8hntpyma', terms: null, website: null },
};

export const whatsappHref = (): LinkValue => (WHATSAPP.number ? `https://wa.me/${WHATSAPP.number}` : null);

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

/** Profiles that belong to Trade with Ankit / Ankit Jain, for search engines ("sameAs"). MBL's channels are not. */
export const OWN_PROFILES = [LINKS.instagram, `https://www.youtube.com/channel/${YOUTUBE_CHANNEL_ID}`].filter((x): x is string => !!x);
