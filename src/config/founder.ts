/**
 * ─────────────────────────────────────────────────────────────
 *  FOUNDER — everything personal to this site lives here.
 * ─────────────────────────────────────────────────────────────
 * To build "Trade with Srujan" from this codebase, replace this file, the links in
 * links.ts, the brand list in partners.ts and the assets listed in assets.ts.
 *
 * Source: the client-confirmed text of Ankit's YouTube channel description (Dec 2026) and the
 * project brief (Ankit Jain is one of the founders of Market Breakout Live).
 * Rules: use only client-supplied facts. Anything not yet supplied is written as [[placeholder]]
 * and shows a visible "to be confirmed" marker on the site. Never add years of experience,
 * profits, win rates, subscriber milestones, awards, qualifications or achievements.
 */

import { FOUNDER_PHOTO } from './assets';

export interface FounderPhoto {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface JourneyChapter {
  /** Short label, e.g. a year or "Today". Placeholder until supplied. */
  period: string;
  title: string;
  text: string;
}

export const FOUNDER = {
  /** Full name, as used in copy. */
  name: 'Ankit Jain',
  firstName: 'Ankit',
  /** Two-letter monogram used when no photo is available. */
  initials: 'AJ',

  /** Brand name pieces — the logo renders "Trade with" + the gold first name. */
  brand: 'Trade with Ankit',
  brandPrefix: 'Trade with',
  /** Lower-case handle used on posters, OG images and footers. */
  handle: 'tradewithankit',

  /** Verified (client brief): Ankit Jain is one of the founders of Market Breakout Live. */
  role: 'Co-founder, Market Breakout Live (MBL)',

  /** Confirmed (channel description). */
  positioning: 'Gold & Crypto Live Trading in Hindi.',
  language: 'Hindi',
  /** Confirmed primary markets (channel description). */
  markets: ['Gold (XAUUSD)', 'Bitcoin (BTC)', 'Cryptocurrency'],
  /** Confirmed content focus (channel description), in the client's order. */
  focus: [
    'Live trading during the New York session',
    'Price action analysis',
    'Important market levels',
    'Intraday trading setups',
    'Entry, stop-loss and target explanations',
    'The reasoning behind each trading setup',
    'US economic events — CPI, NFP and Federal Reserve announcements',
    'How gold and crypto react to those events',
    'Practical risk management',
    'Trading psychology',
  ],
  /**
   * Published live-session schedule (channel description). Always presented as the
   * published schedule — never as proof that a stream is live right now.
   */
  schedule: { days: 'Monday to Friday', time: '7 PM – 10 PM IST', short: 'Mon–Fri · 7–10 PM IST' },
  /** Channel-description disclaimer, written in the third person for the website. */
  disclaimer:
    'Content is for educational purposes only, not personalised investment advice. Trading involves significant risk of loss. Ankit Jain is not a SEBI-registered investment adviser.',

  /** Portrait — set in assets.ts (FOUNDER_PHOTO). Null = monogram placeholder card. */
  photo: (FOUNDER_PHOTO.src && !FOUNDER_PHOTO.placeholder
    ? { src: FOUNDER_PHOTO.src, alt: 'Ankit Jain', width: FOUNDER_PHOTO.width, height: FOUNDER_PHOTO.height }
    : null) as FounderPhoto | null,

  /** About page: concise introduction, built only from the confirmed channel description. */
  intro:
    'Ankit Jain trades gold and crypto live, in Hindi. During the New York session he walks through price action and the important market levels, and explains each intraday setup — the entry, the stop-loss, the target and the reasoning behind it.',
  introMore:
    'Sessions also cover how gold and crypto react to US economic events such as CPI, NFP and Federal Reserve announcements, along with practical risk management and trading psychology.',

  /** About page timeline. Confirmed items are plain text; the rest are client placeholders. */
  journey: [
    {
      period: '[[Year]]',
      title: 'How it started',
      text: '[[How Ankit’s journey in the markets began — to be supplied by the client.]]',
    },
    {
      period: '[[Year]]',
      title: 'Market Breakout Live',
      text: 'Co-founded Market Breakout Live (MBL). [[Year and any further detail to be supplied by the client.]]',
    },
    {
      period: 'Today',
      title: 'Trade with Ankit',
      text: 'Gold & crypto live trading in Hindi — Monday to Friday, 7 PM – 10 PM IST (published schedule).',
    },
  ] satisfies JourneyChapter[],

  /** About page: what the platform is for. Describes the site itself — no claims. */
  community: {
    heading: 'Learn the reasoning, together.',
    text: 'Trade with Ankit brings together live sessions, platform benefits and a free Telegram community, with a focus on gold and crypto. Everything shared here is for learning — never as tips.',
  },
};
