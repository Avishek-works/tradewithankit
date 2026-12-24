/**
 * ─────────────────────────────────────────────────────────────
 *  PARTNERS — all brand-page content lives here.
 * ─────────────────────────────────────────────────────────────
 * Formatting helpers available in any string:
 *   *word*          → gold accent (headlines)
 *   [[text]]        → visible "to be confirmed" placeholder for client input
 *
 * CLIENT INSTRUCTION (December 2026): INDmoney benefits are claimed on WhatsApp, ELEFIN through @MBLGoldBot, and
 * LEMONN step 3 has two separate buttons (VIP Trading Club, Pro Intraday Course). Otherwise the offers, steps, conditions, claim procedures and FAQs follow the current
 * Market Breakout Live (MBL) brand pages (its src/config/partners.ts). Update them when MBL's change.
 * MBL branding becomes Trade with Ankit, EXCEPT where the name is part of how the offer really works:
 * the @MBLGoldBot claims bot, the "mbl" partner code, and the affiliate disclosures (referral links
 * may pay MBL, so that must stay stated).
 * CoinSwitch is not on MBL: its benefits and steps restate the client's own poster, and its claim
 * step is this site's automated verification (config/verification.ts).
 *
 * Order here = order everywhere (cards, menus, offers): client-specified.
 * Partner URLs live in src/config/links.ts; logos in brands.ts; posters in assets.ts.
 */
import { FOUNDER } from './founder';
import { WHATSAPP } from './links';
import { POSTERS, type PosterAsset } from './assets';

export type PartnerSlug = 'coinswitch' | 'elefin' | 'shark-exchange' | 'upstox' | 'lemonn' | 'ind';
export type CategoryId = 'gold-crypto' | 'indian-markets';

export type StepAction =
  | { kind: 'account'; label: string }
  | { kind: 'scroll'; label: string; target: string }
  | { kind: 'link'; label: string; link: 'vipClub' | 'telegram' | 'telegramClaims' | 'proCourse' | 'whatsapp' };

export interface PartnerStep {
  title: string;
  /** Optional one-liner under the title. */
  body?: string;
  /** Omit for a step that is information only. */
  action?: StepAction;
  /** Optional second button beside the first. */
  secondAction?: StepAction;
}

export interface Faq {
  q: string;
  a: string;
}

export type ClaimFormId = 'upstox-claim' | 'shark-claim' | 'coinswitch-claim';

export interface OfferCard {
  /** Also the scroll target, e.g. "conditions". */
  id: string;
  title: string;
  body?: string;
  items?: string[];
  code?: { label: string; value: string };
}

export interface Partner {
  slug: PartnerSlug;
  name: string;
  category: CategoryId;
  /** Brand accent on its card and page. Gold stays the colour of the main buttons. */
  tone: string;
  /** Line pattern behind this brand's hero and poster. */
  motif: 'globe' | 'facets' | 'fins' | 'curves' | 'arcs' | 'ascent';
  seo: { title: string; description: string };
  /** Homepage card: one benefit-oriented line. */
  directory: { summary: string };
  hero: {
    eyebrow: string;
    headline: string;
    sub: string;
    ctaLabel: string;
  };
  steps: PartnerStep[];
  /** Short highlighted note directly under the steps. */
  stepsNote?: string;
  offer: {
    /** Read by screen readers only when the poster stands alone (no cards). */
    heading: string;
    intro?: string;
    /** null = artwork not supplied yet: the poster section stays off the page. */
    poster: PosterAsset | null;
    /**
     * How the poster is staged (the artwork is always shown whole):
     *   frame: corner brackets · showcase: side rails · panel: set into a charcoal card
     *   stage: poster on the left, heading and info cards on the right
     */
    layout: 'frame' | 'showcase' | 'panel' | 'stage';
    cards?: OfferCard[];
    /** Small caveat under the poster / cards. */
    caveat?: string;
  };
  claim:
    | { kind: 'form'; formId: ClaimFormId; heading: string; intro?: string; nextSteps: string[] }
    /** Claimed by messaging us on WhatsApp. */
    | { kind: 'whatsapp'; heading: string; intro: string; nextSteps: string[] }
    | { kind: 'none' };
  /** Empty = no FAQ section on the page. */
  faqs: Faq[];
  disclosures: string[];
}

/** ELEFIN campaign condition — change here and it updates everywhere. */
export const ELEFIN_MIN_DEPOSIT = '$50';

export const INDIA_RISK =
  'Investments in the securities market are subject to market risks. Read all the related documents carefully before investing.';
export const CRYPTO_RISK =
  'Crypto products and NFTs are unregulated and can be highly risky. There may be no regulatory recourse for any loss from such transactions.';
/** Client-confirmed disclaimer (Ankit's channel description) — replaces MBL's own "not advice" line. */
const NOT_ADVICE = FOUNDER.disclaimer;
const BENEFITS_CAVEAT = 'Benefits depend on verification and platform terms; they are not guaranteed.';
const OFFER_TERMS =
  'Offers and benefits are subject to the platform’s terms, eligibility checks and availability, are not guaranteed, and may be changed or withdrawn without notice.';
const OVERSEAS =
  'Residents of India should make sure any transfer to an overseas platform complies with applicable law, including FEMA and the RBI’s Liberalised Remittance Scheme, and may refer to the RBI’s Alert List of unauthorised trading platforms.';
const PRIVACY = 'Details submitted through this page are used only to verify and process your benefit request. See our Privacy Policy.';
const TAX = 'Gains on virtual digital assets may be subject to tax in India. Consult a qualified tax adviser.';
/** The referral links are shared with MBL, so both possible recipients are named. */
const referral = (when: string) =>
  `This page uses a referral link. ${FOUNDER.brand}, or Market Breakout Live (MBL), which ${FOUNDER.name} co-founded, may receive compensation when you ${when} through it.`;

/** Steps and FAQs shared by Upstox and INDmoney. Upstox claims with a form; INDmoney overrides its claim step below. */
const formBrand = (name: string, article: string, formId: ClaimFormId): Pick<Partner, 'hero' | 'steps' | 'stepsNote' | 'claim' | 'faqs' | 'disclosures'> => ({
  hero: {
    eyebrow: 'Indian Markets',
    headline: 'Open. Trade. *Unlock.*',
    sub: `Open your ${name} account, check your benefits and claim them with one short form.`,
    ctaLabel: `Open ${name} account`,
  },
  steps: [
    {
      title: 'Open account',
      body: `Sign up and complete KYC on ${name} using the link below.`,
      action: { kind: 'account', label: 'Open account' },
    },
    {
      title: 'Place your first trade',
      body: `Complete your first F&O trade on ${name}.`,
    },
    {
      title: 'Claim benefits',
      body: 'Fill in this short form. We reply within 48 hours.',
      action: { kind: 'scroll', label: 'Fill form', target: 'claim' },
    },
  ],
  stepsNote: `You will get MRR indicator access directly on ${name}. Search MRR in the indicator tab on ${name}’s chart.`,
  claim: {
    kind: 'form',
    formId,
    heading: `Claim your *${name} benefits.*`,
    intro: `Takes under a minute. We only need details to match your ${name} account.`,
    nextSteps: [
      `Your details get verified with ${name}.`,
      'Our team reviews your request within 48 hours.',
      'Eligible benefits are issued as per the campaign terms.',
    ],
  },
  faqs: [
    {
      q: 'How do I open an account?',
      a: `Tap “Open ${name} account” to go to ${name}’s official account-opening page. Registration and KYC are completed directly with ${name}.`,
    },
    {
      q: 'How do I claim my benefits?',
      a: 'After your account is active and your first F&O trade is complete, submit the claim form on this page with your registered mobile number and account reference. We verify every request before benefits are issued.',
    },
    {
      q: 'How long does verification take?',
      a: `Our team reviews requests and gets back to you within 48 hours. ${name}’s own KYC timelines are separate and handled by ${name}.`,
    },
    {
      q: 'Where can I join the community?',
      a: `The free ${FOUNDER.brand} Telegram community is open to everyone. Join it from the homepage.`,
    },
    {
      q: 'What if I haven’t received my benefits?',
      a: 'If 48 hours have passed since you submitted the form, message us on WhatsApp with your name and registered mobile number. Never share passwords or OTPs.',
    },
  ],
  disclosures: [
    referral(`open ${article} ${name} account`),
    `${name} is solely responsible for its products, services, account opening and KYC.`,
    INDIA_RISK,
    OFFER_TERMS,
    PRIVACY,
    NOT_ADVICE,
  ],
});

/** INDmoney: same journey as Upstox, but benefits are claimed on WhatsApp (client instruction). */
function indmoney() {
  const base = formBrand('INDmoney', 'an', 'upstox-claim');
  const claimText = 'If you have opened your account through our INDmoney link, message us on WhatsApp to claim your benefits.';
  const faqAnswers: Record<string, string> = {
    'How do I claim my benefits?': `${claimText} Our number is ${WHATSAPP.display}.`,
    'What if I haven’t received my benefits?': 'If 48 hours have passed since you messaged us, reply in the same WhatsApp chat with your name and registered mobile number. Never share passwords or OTPs.',
  };
  return {
    ...base,
    hero: { ...base.hero, sub: 'Open your INDmoney account, check your benefits and claim them on WhatsApp.' },
    steps: [...base.steps.slice(0, 2), { title: 'Claim benefits', body: claimText, action: { kind: 'link', label: 'Message us on WhatsApp', link: 'whatsapp' } }] satisfies PartnerStep[],
    claim: {
      kind: 'whatsapp',
      heading: 'Claim your *INDmoney benefits.*',
      intro: claimText,
      nextSteps: ['Your details get verified with INDmoney.', 'Our team replies within 48 hours.', 'Eligible benefits are issued as per the campaign terms.'],
    } satisfies Partner['claim'],
    faqs: base.faqs.map((f) => ({ ...f, a: faqAnswers[f.q] ?? f.a })),
    disclosures: base.disclosures.filter((d) => d !== PRIVACY),
  };
}

export const PARTNERS: Partner[] = [
  /* ═════════════ GOLD & CRYPTO ═════════════ */
  /* ───────────── CoinSwitch (own campaign and automated verification) ───────────── */
  {
    slug: 'coinswitch',
    name: 'CoinSwitch',
    category: 'gold-crypto',
    tone: '#5fbfae',
    motif: 'globe',
    seo: {
      title: `CoinSwitch × ${FOUNDER.brand} — 1 trade, 3 free benefits`,
      description: `Open your CoinSwitch account through ${FOUNDER.brand}, complete KYC, place your first trade and verify your details to unlock VIP access. Terms apply.`,
    },
    directory: { summary: '1 trade. 3 free benefits, with VIP access.' },
    hero: {
      eyebrow: 'Gold & Crypto',
      headline: '1 trade. *3 free benefits.*',
      sub: 'Open your CoinSwitch account, place your first trade and verify it here to unlock VIP access.',
      ctaLabel: 'Open CoinSwitch account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Sign up on CoinSwitch using our link and complete KYC.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Place your first trade',
        body: 'Complete your first trade on CoinSwitch.',
        action: { kind: 'scroll', label: 'See the benefits', target: 'benefits' },
      },
      {
        title: 'Verify & unlock VIP access',
        body: 'Enter your registered mobile and CoinSwitch user ID. Once your steps are confirmed, you get a personal, one-time invite to the VIP Telegram group.',
        action: { kind: 'scroll', label: 'Verify now', target: 'claim' },
      },
    ],
    offer: {
      heading: `The current *CoinSwitch × ${FOUNDER.brand}* campaign`,
      intro: 'Benefits are issued after your request is verified.',
      poster: POSTERS.coinswitch,
      layout: 'stage',
      cards: [
        { id: 'benefits', title: 'Your 3 free benefits', items: ['Gold & Crypto Trading Course', 'US Stocks VIP Club', 'MRR Indicator'] },
        { id: 'conditions', title: 'How to qualify', items: ['Sign up on CoinSwitch using our link', 'Complete KYC', 'Place your first trade'] },
      ],
      caveat: BENEFITS_CAVEAT,
    },
    claim: {
      kind: 'form',
      formId: 'coinswitch-claim',
      heading: 'Verify & unlock *VIP access.*',
      intro: 'Takes under a minute. We match your registered mobile and CoinSwitch user ID with the campaign data.',
      nextSteps: [
        'We check your details against the campaign data straight away.',
        'Completed: you get a personal, one-time invite to the VIP Telegram group.',
        'Not found yet: the data may take time to update — check again after 24 hours.',
      ],
    },
    faqs: [
      {
        q: 'How do I open an account?',
        a: 'Tap “Open CoinSwitch account” to go to CoinSwitch’s official account-opening page. Registration and KYC are completed directly with CoinSwitch.',
      },
      {
        q: 'How do I claim my benefits?',
        a: 'After you have completed KYC and placed your first trade, submit the form on this page with your registered mobile number and CoinSwitch user ID. Both must match the same campaign record.',
      },
      {
        q: 'How long does verification take?',
        a: 'Verification runs as soon as you submit. Campaign data may take some time to update — if your details are not found yet, check again after 24 hours from your first attempt. CoinSwitch’s own KYC timelines are separate and handled by CoinSwitch.',
      },
      {
        q: 'Where can I access the VIP community?',
        a: 'When your campaign steps are verified, this page shows a personal invite link to the VIP Telegram group. It admits one person and expires, so please don’t share it. The free Telegram community is open to everyone.',
      },
      {
        q: 'What if my details still can’t be found?',
        a: 'If verification still can’t find your record 24 hours after your first attempt, message us on WhatsApp with your name and registered mobile number. Never share passwords or OTPs.',
      },
    ],
    disclosures: [
      `${FOUNDER.brand} may receive compensation when you open a CoinSwitch account using links on this page.`,
      'CoinSwitch is solely responsible for its products, services, account opening and KYC.',
      CRYPTO_RISK,
      TAX,
      OFFER_TERMS,
      PRIVACY,
      NOT_ADVICE,
    ],
  },

  /* ───────────── ELEFIN ───────────── */
  {
    slug: 'elefin',
    name: 'ELEFIN',
    category: 'gold-crypto',
    tone: '#cbb477',
    motif: 'facets',
    seo: {
      title: `ELEFIN × ${FOUNDER.brand} — Gold & BTC VIP Club`,
      description: `Open your ELEFIN account through ${FOUNDER.brand}, make a minimum deposit of ${ELEFIN_MIN_DEPOSIT} and claim Gold & BTC VIP Club access on Telegram. Eligibility and risk disclosures apply.`,
    },
    directory: { summary: 'Gold & BTC benefits with VIP Club access.' },
    hero: {
      eyebrow: 'Gold & Crypto',
      headline: 'Explore a world *beyond the markets.*',
      sub: 'Open an ELEFIN account for gold and crypto, make the eligible deposit and claim your benefits.',
      ctaLabel: 'Open ELEFIN account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Register and verify on ELEFIN.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Make your deposit',
        body: `Make a minimum deposit of ${ELEFIN_MIN_DEPOSIT}.`,
        action: { kind: 'scroll', label: 'Read the conditions', target: 'conditions' },
      },
      {
        title: 'Claim Gold & BTC VIP Club',
        body: 'If you have opened an ELEFIN account, message our Telegram bot with your registered email ID to claim your benefits.',
        action: { kind: 'link', label: 'Message @MBLGoldBot', link: 'telegramClaims' },
      },
    ],
    offer: {
      heading: `The current *ELEFIN × ${FOUNDER.brand}* campaign`,
      intro: 'The conditions below apply to every claim.',
      poster: POSTERS.elefin,
      layout: 'stage',
      cards: [
        {
          id: 'partner-change',
          title: 'ELEFIN partner change process',
          body: 'Raise a request from the profile area → Suggest a Feature → Request Partner Change.',
          code: { label: 'Partner code', value: 'mbl' },
        },
        {
          id: 'conditions',
          title: 'Campaign conditions',
          items: ['Deposit must be made into an ELEFIN account opened through the link on this page.', `Minimum deposit ${ELEFIN_MIN_DEPOSIT}.`],
        },
      ],
      caveat: BENEFITS_CAVEAT,
    },
    claim: { kind: 'none' },
    faqs: [],
    disclosures: [
      referral('register or deposit'),
      'ELEFIN is an international platform. It may not be regulated by Indian authorities, and Indian investor-protection mechanisms may not apply.',
      OVERSEAS,
      CRYPTO_RISK,
      'Trading gold, crypto and leveraged products carries a high risk of loss. Never trade with money you cannot afford to lose.',
      OFFER_TERMS,
      NOT_ADVICE,
    ],
  },

  /* ───────────── SHARK Exchange ───────────── */
  {
    slug: 'shark-exchange',
    name: 'SHARK Exchange',
    category: 'gold-crypto',
    tone: '#6ea8dc',
    motif: 'fins',
    seo: {
      title: `SHARK Exchange × ${FOUNDER.brand} — First-trade benefits`,
      description: `Open your SHARK Exchange account through ${FOUNDER.brand}, complete your first qualifying trade and claim your benefits with a short form. Risk disclosures apply.`,
    },
    directory: { summary: 'First-trade benefits, claimed with a short form.' },
    hero: {
      eyebrow: 'Gold & Crypto',
      headline: 'Make your *first move.*',
      sub: 'Open your SHARK Exchange account, complete your first trade and claim your benefits.',
      ctaLabel: 'Open SHARK Exchange account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Register and verify on SHARK Exchange, then complete your first trade.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Claim your benefits',
        body: 'Submit the claim form. We reply within 48 hours.',
        action: { kind: 'scroll', label: 'Go to claim form', target: 'claim' },
      },
    ],
    offer: {
      heading: `The current *SHARK Exchange × ${FOUNDER.brand}* campaign`,
      poster: POSTERS['shark-exchange'],
      layout: 'panel',
      caveat: BENEFITS_CAVEAT,
    },
    claim: {
      kind: 'form',
      formId: 'shark-claim',
      heading: 'Claim your *first-trade benefits.*',
      nextSteps: [
        'Your details get verified with SHARK Exchange.',
        'Our team reviews your request within 48 hours.',
        'Eligible benefits are issued as per the campaign terms.',
      ],
    },
    faqs: [],
    disclosures: [
      referral('register or trade'),
      'SHARK Exchange is registered with India’s Financial Intelligence Unit (FIU-IND). This is an anti-money-laundering registration; it is not an endorsement of the platform and does not provide investor protection.',
      CRYPTO_RISK,
      TAX,
      OVERSEAS,
      OFFER_TERMS,
      NOT_ADVICE,
    ],
  },

  /* ═════════════ INDIAN MARKETS ═════════════ */
  /* ───────────── Upstox ───────────── */
  {
    slug: 'upstox',
    name: 'Upstox',
    category: 'indian-markets',
    tone: '#b18be8',
    motif: 'curves',
    seo: {
      title: `Upstox × ${FOUNDER.brand} — Open your account & claim your benefits`,
      description: `Open your Upstox account through ${FOUNDER.brand}, complete your first F&O trade and submit your details to request your benefits. Terms apply.`,
    },
    directory: { summary: 'Community benefits via a quick claim form.' },
    ...formBrand('Upstox', 'an', 'upstox-claim'),
    offer: { heading: `The current *Upstox × ${FOUNDER.brand}* campaign`, poster: POSTERS.upstox, layout: 'showcase', caveat: BENEFITS_CAVEAT },
  },

  /* ───────────── LEMONN ───────────── */
  {
    slug: 'lemonn',
    name: 'LEMONN',
    category: 'indian-markets',
    tone: '#e2c84f',
    motif: 'arcs',
    seo: {
      title: `LEMONN × ${FOUNDER.brand} — Open your account & unlock exclusive offers`,
      description: `Open your LEMONN account through ${FOUNDER.brand}, unlock the current exclusive offers and join the VIP Trading Club. Terms apply.`,
    },
    directory: { summary: 'Pro Intraday Course and VIP Trading Club.' },
    hero: {
      eyebrow: 'Indian Markets',
      headline: 'Make your next market move *count.*',
      sub: `Open your LEMONN account through ${FOUNDER.brand} to unlock exclusive benefits.`,
      ctaLabel: 'Open LEMONN account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Sign up and complete KYC on LEMONN using the link below.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Place your first trade',
        body: 'Complete your first F&O trade on LEMONN.',
      },
      {
        title: 'Claim benefits',
        body: 'Get the Pro Intraday Course and join the VIP Trading Club.',
        action: { kind: 'link', label: 'Pro Intraday Course', link: 'proCourse' },
        secondAction: { kind: 'link', label: 'Join VIP Trading Club', link: 'vipClub' },
      },
    ],
    stepsNote: 'You will get MRR indicator access directly on LEMONN. Search MRR in the indicator tab on LEMONN’s chart.',
    offer: { heading: `The current *LEMONN × ${FOUNDER.brand}* campaign`, poster: POSTERS.lemonn, layout: 'frame', caveat: BENEFITS_CAVEAT },
    claim: { kind: 'none' },
    faqs: [
      {
        q: 'How do I open an account?',
        a: `Tap “Open LEMONN account”. You’ll be taken to LEMONN’s official account-opening page, where you complete registration and KYC directly with LEMONN. ${FOUNDER.brand} never sees or asks for your login details.`,
      },
      {
        q: 'How do I claim my benefits?',
        a: 'Once your account is active and your first F&O trade is complete, use the buttons in Step 3 on this page. If anything is unclear, message us on WhatsApp.',
      },
      {
        q: 'How long does verification take?',
        a: 'Account verification (KYC) is handled by LEMONN and follows its own timelines. For offer queries, our team aims to respond within 48 hours.',
      },
      {
        q: 'Where can I access the VIP community?',
        a: 'Use Step 3 on this page to join the VIP Trading Club.',
      },
      {
        q: 'What if I haven’t received my benefits?',
        a: 'Message support on WhatsApp with your name, registered mobile number and the date you opened your account. We’ll check with LEMONN and update you. Never share passwords or OTPs.',
      },
    ],
    disclosures: [
      referral('open a LEMONN account'),
      'LEMONN is solely responsible for its products, services, account opening and KYC.',
      INDIA_RISK,
      OFFER_TERMS,
      NOT_ADVICE,
    ],
  },

  /* ───────────── INDmoney ───────────── */
  {
    slug: 'ind',
    name: 'INDmoney',
    category: 'indian-markets',
    tone: '#8ea2f2',
    motif: 'ascent',
    seo: {
      title: `INDmoney × ${FOUNDER.brand} — Open your account & claim your benefits`,
      description: `Open your INDmoney account through ${FOUNDER.brand}, complete your first F&O trade and message us on WhatsApp to claim your benefits. Terms apply.`,
    },
    directory: { summary: 'Pro Course, MRR Indicator and VIP Trading Club.' },
    ...indmoney(),
    offer: { heading: `The current *INDmoney × ${FOUNDER.brand}* campaign`, poster: POSTERS.ind, layout: 'showcase', caveat: BENEFITS_CAVEAT },
  },
];

export const CATEGORIES: Record<CategoryId, { id: CategoryId; name: string; description: string }> = {
  'gold-crypto': {
    id: 'gold-crypto',
    name: 'Gold & Crypto',
    description: 'Open an account, complete the steps, unlock your benefits.',
  },
  'indian-markets': {
    id: 'indian-markets',
    name: 'Indian Markets',
    description: 'Explore brands for the Indian stock market and their exclusive offers.',
  },
};

export function getPartner(slug: string): Partner | undefined {
  return PARTNERS.find((p) => p.slug === slug);
}

export function partnersIn(category: CategoryId): Partner[] {
  return PARTNERS.filter((p) => p.category === category);
}
