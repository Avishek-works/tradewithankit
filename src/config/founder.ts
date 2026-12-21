/**
 * ─────────────────────────────────────────────────────────────
 *  FOUNDER — everything personal to this site lives here.
 * ─────────────────────────────────────────────────────────────
 * To build "Trade with Srujan" from this codebase, replace this file, the links in
 * links.ts, the brand list in partners.ts and the images in /public/founder.
 *
 * Rules (from the brief): use only client-supplied facts. Anything not yet supplied is
 * written as [[placeholder]] and shows a visible "to be confirmed" marker on the site.
 * Never add trading results, credentials, returns or achievements that were not supplied.
 */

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

  /**
   * Portrait. TODO(client): supply a photo (min. 800×1000, 4:5) → /public/founder/ankit.jpg and set:
   *   { src: '/founder/ankit.jpg', alt: 'Ankit Jain', width: 800, height: 1000 }
   */
  photo: null as FounderPhoto | null,

  /** About page: one short, personal introduction. */
  intro:
    '[[A short, first-person introduction from Ankit — who he is, what he trades and why he started Trade with Ankit. To be supplied by the client.]]',

  /** About page timeline. Titles follow the brief; the text is supplied by the client. */
  journey: [
    {
      period: '[[Year]]',
      title: 'How it started',
      text: '[[How Ankit’s journey in the markets began — to be supplied.]]',
    },
    {
      period: '[[Year]]',
      title: 'Into the markets',
      text: '[[Trading and market interests — gold, crypto, Indian markets — in Ankit’s own words.]]',
    },
    {
      period: '[[Year]]',
      title: 'Building an audience',
      text: '[[How the audience grew — channels, live sessions, milestones the client wishes to share.]]',
    },
    {
      period: '[[Year]]',
      title: 'Growing the community',
      text: 'Co-founded Market Breakout Live (MBL) with Srujan. [[Year and any further detail to be confirmed by the client.]]',
    },
    {
      period: 'Today',
      title: 'Trade with Ankit',
      text: '[[Why Trade with Ankit was started and what it focuses on — to be supplied.]]',
    },
  ] satisfies JourneyChapter[],

  /** About page: what the platform is for. Describes the site itself — no claims. */
  community: {
    heading: 'Built for everyday traders.',
    text: 'Trade with Ankit brings together platform benefits, live sessions and a free trading community — for beginners and experienced traders alike, with a focus on gold and crypto. Everything shared here is for learning, never as tips.',
  },
};
