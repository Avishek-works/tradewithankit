/**
 * ─────────────────────────────────────────────────────────────
 *  PARTNERS — all brand-page content lives here.
 * ─────────────────────────────────────────────────────────────
 * Formatting helpers available in any string:
 *   *word*          → gold accent (headlines)
 *   [[text]]        → visible "to be confirmed" placeholder for client input
 *
 * Partner URLs live in src/config/links.ts (PARTNER_LINKS); logos in src/config/brands.ts.
 * Do not add offer amounts, rewards or eligibility rules that the partner has not confirmed
 * in writing. Content for ELEFIN, SHARK EXCHANGE, LEMONN and IND Money follows the approved
 * Market Breakout Live brand pages; COINSWITCH follows the IND Money page.
 *
 * Trade with Srujan: same file without the COINSWITCH entry.
 */
import { FOUNDER } from './founder';

export type PartnerSlug = 'elefin' | 'shark-exchange' | 'coinswitch' | 'lemonn' | 'ind';
export type CategoryId = 'gold-crypto' | 'indian-markets';

export type StepAction =
  | { kind: 'account'; label: string }
  | { kind: 'scroll'; label: string; target: string }
  | { kind: 'link'; label: string; link: 'vipClub' | 'telegram' | 'telegramClaims' | 'proCourse' };

export interface PartnerStep {
  title: string;
  /** Optional one-liner under the title. */
  body?: string;
  action: StepAction;
}

export interface Faq {
  q: string;
  a: string;
}

export type ClaimFormId = 'ind-claim' | 'shark-claim' | 'coinswitch-claim';

export interface Partner {
  slug: PartnerSlug;
  name: string;
  category: CategoryId;
  seo: { title: string; description: string };
  /** Homepage card: one benefit-oriented line + the short journey. */
  directory: { summary: string; journey: string[] };
  hero: {
    eyebrow: string;
    headline: string;
    sub: string;
    ctaLabel: string;
  };
  /** Two or three steps. */
  steps: PartnerStep[];
  offer: {
    heading: string;
    intro: string;
    poster: { src: string | null; alt: string; ratio: '4/5' | '1/1' | '16/9' };
    details: { label: string; value: string }[];
  };
  benefits?: { heading: string; intro: string; items: { title: string; body: string }[] };
  conditions?: { heading: string; highlight: { value: string; label: string }; items: string[] };
  claim:
    | { kind: 'form'; formId: ClaimFormId; heading: string; intro: string; nextSteps: string[] }
    | { kind: 'telegram'; heading: string; intro: string; steps: string[] }
    | { kind: 'none' };
  faqs: Faq[];
  disclosures: string[];
}

const BRAND = FOUNDER.brand;

/** ELEFIN campaign condition — change here and it updates everywhere. */
export const ELEFIN_MIN_DEPOSIT = '50$';

export const INDIA_RISK =
  'Investments in the securities market are subject to market risks. Read all the related documents carefully before investing.';
export const CRYPTO_RISK =
  'Crypto products and NFTs are unregulated and can be highly risky. There may be no regulatory recourse for any loss from such transactions.';
const NOT_ADVICE = `${BRAND} content is for education and information only and is not investment advice or a recommendation to buy or sell any product. [[Client to confirm regulatory registration status, if any.]]`;
const OFFER_TERMS =
  'Offers and benefits are subject to the platform’s terms, eligibility checks and availability, are not guaranteed, and may be changed or withdrawn without notice.';
const OVERSEAS =
  'Residents of India should make sure any transfer to an overseas platform complies with applicable law, including FEMA and the RBI’s Liberalised Remittance Scheme, and may refer to the RBI’s Alert List of unauthorised forex trading platforms.';
const VDA_TAX = 'Gains on virtual digital assets may be subject to tax in India. Consult a qualified tax adviser.';
const affiliate = (name: string, what = 'open an account') =>
  `${BRAND} may have an affiliate or referral arrangement with ${name} and may receive compensation when you ${what} using links on this page. [[Client to confirm each arrangement.]]`;
const FORM_DATA = 'Details submitted through this page are used only to verify and process your benefit request. See our Privacy Policy.';

export const PARTNERS: Partner[] = [
  /* ───────────────────────────── ELEFIN ───────────────────────────── */
  {
    slug: 'elefin',
    name: 'ELEFIN',
    category: 'gold-crypto',
    seo: {
      title: `ELEFIN × ${BRAND} — Gold & BTC benefits with MBL VIP Club access`,
      description: `Open your ELEFIN account through ${BRAND}, make the eligible deposit and claim gold, BTC and MBL VIP Club benefits on Telegram. Eligibility and risk disclosures apply.`,
    },
    directory: {
      summary: 'Gold and BTC benefits with MBL VIP Club access.',
      journey: ['Open account', `Deposit ${ELEFIN_MIN_DEPOSIT}+`, 'Claim on Telegram'],
    },
    hero: {
      eyebrow: 'Gold & Crypto',
      headline: 'Explore a world *beyond the markets.*',
      sub: 'Open an ELEFIN account for gold and crypto, make the eligible deposit and claim your Gold & BTC VIP benefits.',
      ctaLabel: 'Open ELEFIN account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Register and verify on ELEFIN’s official page.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Make your deposit',
        body: `Minimum deposit ${ELEFIN_MIN_DEPOSIT}. Read the conditions first — a deposit alone may not qualify.`,
        action: { kind: 'scroll', label: 'Read the conditions', target: 'conditions' },
      },
      {
        title: 'Claim Gold & BTC VIP benefits',
        body: 'Message the MBL team on Telegram to claim your gold, BTC and VIP Club benefits.',
        action: { kind: 'link', label: 'Claim on Telegram', link: 'telegramClaims' },
      },
    ],
    offer: {
      heading: 'The current *ELEFIN* campaign',
      intro: 'The conditions below apply to every claim.',
      poster: { src: null, alt: 'ELEFIN gold and BTC benefits campaign poster', ratio: '4/5' },
      details: [
        { label: 'Benefits', value: 'Gold-related benefits · BTC-related benefits · MBL VIP Club access [[exact benefit values to be confirmed]]' },
        { label: 'Minimum deposit', value: `${ELEFIN_MIN_DEPOSIT} [[subject to campaign terms]]` },
        { label: 'Validity', value: '[[Campaign start and end dates]]' },
      ],
    },
    benefits: {
      heading: 'What eligible members *can claim.*',
      intro: 'Benefits are issued after verification and only where the campaign conditions are met.',
      items: [
        { title: 'Gold-related benefits', body: '[[Benefit details and value — to be confirmed by ELEFIN / MBL.]]' },
        { title: 'BTC-related benefits', body: '[[Benefit details and value — to be confirmed by ELEFIN / MBL.]]' },
        { title: 'MBL VIP Club access', body: 'An invitation to the MBL VIP Club for eligible members. [[Confirm access duration and conditions.]]' },
      ],
    },
    conditions: {
      heading: 'Campaign *conditions.*',
      highlight: { value: ELEFIN_MIN_DEPOSIT, label: 'Minimum eligible deposit' },
      items: [
        'Deposit must be made into an ELEFIN account opened through the link on this page. [[Confirm]]',
        '[[Whether the deposit must be maintained, and for how long.]]',
        '[[Eligible countries / regions.]]',
        '[[Campaign start and end dates.]]',
        'Benefits are subject to verification by ELEFIN and MBL and are not guaranteed.',
      ],
    },
    claim: {
      kind: 'telegram',
      heading: 'How claiming *works.*',
      intro: 'ELEFIN claims are handled personally by the MBL team on Telegram.',
      steps: [
        'Message the team on Telegram using the button below.',
        'Share your ELEFIN account ID and the email or mobile used to register. [[Confirm required details]]',
        'If asked, share a screenshot of your deposit confirmation — hide any balances or personal data you don’t need to share.',
        'The team verifies with ELEFIN and confirms your eligible benefits.',
      ],
    },
    faqs: [
      {
        q: 'How do I open an account?',
        a: 'Use “Open ELEFIN account” to go to ELEFIN’s official registration page and complete its verification steps there.',
      },
      {
        q: `Is a ${ELEFIN_MIN_DEPOSIT} deposit enough to qualify?`,
        a: `The current campaign communicates a minimum deposit of ${ELEFIN_MIN_DEPOSIT}. Other conditions — such as how long the deposit must be maintained — are set in the campaign terms. Please read the conditions on this page before depositing.`,
      },
      {
        q: 'How do I claim my benefits?',
        a: 'Message the MBL team on Telegram with your ELEFIN account details. After verification, eligible benefits are issued under the campaign terms.',
      },
      {
        q: 'How long does verification take?',
        a: 'The team aims to respond within 48 hours. Verification with ELEFIN may occasionally take longer.',
      },
      {
        q: 'Where can I access the VIP community?',
        a: 'Eligible members receive an invitation to the MBL VIP Club after their claim is verified.',
      },
      {
        q: 'What if I haven’t received my benefits?',
        a: 'Message us on WhatsApp or Telegram with your ELEFIN account ID and the date of your deposit. Never share passwords, OTPs or recovery phrases.',
      },
    ],
    disclosures: [
      affiliate('ELEFIN', 'register or deposit'),
      'ELEFIN is an international platform. [[ELEFIN’s regulatory status and jurisdiction — to be provided by the platform.]] It may not be regulated by Indian authorities, and Indian investor-protection mechanisms may not apply.',
      OVERSEAS,
      CRYPTO_RISK,
      'Trading gold, crypto and leveraged products carries a high risk of loss. Never trade with money you cannot afford to lose.',
      OFFER_TERMS,
      NOT_ADVICE,
    ],
  },

  /* ───────────────────────────── SHARK EXCHANGE ───────────────────────────── */
  {
    slug: 'shark-exchange',
    name: 'SHARK EXCHANGE',
    category: 'gold-crypto',
    seo: {
      title: `SHARK EXCHANGE × ${BRAND} — First-trade benefits`,
      description: `Open your SHARK EXCHANGE account through ${BRAND}, complete your first qualifying trade and claim your benefits with a short form. Risk disclosures apply.`,
    },
    directory: {
      summary: 'Explore trading benefits and available MBL offers.',
      journey: ['Open account', 'First trade', 'Claim benefits'],
    },
    hero: {
      eyebrow: 'Gold & Crypto',
      headline: 'Make your *first move.*',
      sub: 'Open your SHARK EXCHANGE account, complete your first trade and claim your benefits.',
      ctaLabel: 'Open SHARK EXCHANGE account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Register and verify on the official page.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Make your first trade',
        body: 'Make a qualifying first trade. [[Minimum size and eligible pairs TBC.]]',
        action: { kind: 'scroll', label: 'See trade details', target: 'offer' },
      },
      {
        title: 'Claim your benefits',
        body: 'Submit the claim form. We reply within 48 hours.',
        action: { kind: 'scroll', label: 'Go to claim form', target: 'claim' },
      },
    ],
    offer: {
      heading: 'The current *SHARK EXCHANGE* campaign',
      intro: 'Benefits are issued after your first trade is verified.',
      poster: { src: null, alt: 'SHARK EXCHANGE first-trade campaign poster', ratio: '4/5' },
      details: [
        { label: 'Benefit', value: '[[First-trade benefit — to be confirmed by SHARK EXCHANGE / MBL]]' },
        { label: 'Qualifying trade', value: '[[Minimum size, eligible pairs, time window]]' },
        { label: 'Validity', value: '[[Campaign start and end dates]]' },
      ],
    },
    claim: {
      kind: 'form',
      formId: 'shark-claim',
      heading: 'Claim your *first-trade benefits.*',
      intro: 'We only need your account identifiers — never passwords.',
      nextSteps: [
        'We verify your first trade with SHARK EXCHANGE.',
        'Our team reviews your request within 48 hours.',
        'Eligible benefits are issued as per the campaign terms.',
      ],
    },
    faqs: [
      {
        q: 'How do I open an account?',
        a: 'Use “Open SHARK EXCHANGE account” to go to the official registration page and complete verification there.',
      },
      {
        q: 'What counts as a first trade?',
        a: 'A qualifying first trade is defined by SHARK EXCHANGE’s campaign terms. [[Minimum size and eligible pairs — to be confirmed.]]',
      },
      {
        q: 'How do I claim my benefits?',
        a: 'After your first qualifying trade, submit the claim form on this page with your exchange account ID. Add a transaction reference if you have one — it helps us verify faster.',
      },
      {
        q: 'How long does verification take?',
        a: 'Our team reviews requests and gets back to you within 48 hours.',
      },
      {
        q: 'Where can I access the VIP community?',
        a: 'Join the free Telegram community from any “Join Telegram” button. [[Client to confirm whether SHARK EXCHANGE users receive VIP Club access.]]',
      },
      {
        q: 'What if I haven’t received my benefits?',
        a: 'If 48 hours have passed since you submitted the form, message us on WhatsApp with your name and exchange account ID. Never share passwords, OTPs, private keys or recovery phrases.',
      },
    ],
    disclosures: [
      affiliate('SHARK EXCHANGE', 'register or trade'),
      'SHARK EXCHANGE is an international platform. [[Regulatory status, registrations and jurisdiction — to be provided by the platform.]] It may not be regulated by Indian authorities, and Indian investor-protection mechanisms may not apply.',
      CRYPTO_RISK,
      VDA_TAX,
      OVERSEAS,
      OFFER_TERMS,
      NOT_ADVICE,
    ],
  },

  /* ───────────────────────────── COINSWITCH (Trade with Ankit only) ───────────────────────────── */
  {
    slug: 'coinswitch',
    name: 'COINSWITCH',
    category: 'gold-crypto',
    seo: {
      title: `COINSWITCH × ${BRAND} — Open your account & claim your benefits`,
      description: `Open your COINSWITCH account through ${BRAND}, then submit a short form to claim the crypto benefits available to the community. Terms and risk disclosures apply.`,
    },
    directory: {
      summary: 'Explore available crypto benefits and account-opening offers.',
      journey: ['Open account', 'Claim benefits'],
    },
    hero: {
      eyebrow: 'Crypto',
      headline: 'Open. Trade crypto. *Unlock.*',
      sub: 'Open your COINSWITCH account, then claim your available benefits with one short form.',
      ctaLabel: 'Open COINSWITCH account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Sign up and complete KYC on COINSWITCH’s official page.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Claim your benefits',
        body: 'Fill in a short form. We reply within 48 hours.',
        action: { kind: 'scroll', label: 'Go to claim form', target: 'claim' },
      },
    ],
    offer: {
      heading: 'The current *COINSWITCH* campaign',
      intro: 'Benefits are issued after your request is verified.',
      poster: { src: null, alt: 'COINSWITCH campaign poster', ratio: '4/5' },
      details: [
        { label: 'Offer', value: '[[Offer details — to be confirmed by COINSWITCH / the client]]' },
        { label: 'Who can claim', value: '[[Eligibility rules]]' },
        { label: 'Validity', value: '[[Campaign dates]]' },
      ],
    },
    benefits: {
      heading: 'Benefits for the *community.*',
      intro: 'Available benefits depend on the current campaign and COINSWITCH’s terms. Each request is verified before benefits are issued.',
      items: [
        { title: '[[Benefit one]]', body: '[[Short description and conditions — to be confirmed by COINSWITCH / the client.]]' },
        { title: '[[Benefit two]]', body: '[[Short description and conditions — to be confirmed by COINSWITCH / the client.]]' },
      ],
    },
    claim: {
      kind: 'form',
      formId: 'coinswitch-claim',
      heading: 'Claim your *COINSWITCH benefits.*',
      intro: 'Takes under a minute. We only need details to match your COINSWITCH account.',
      nextSteps: [
        'We match your details with COINSWITCH’s records.',
        'Our team reviews your request within 48 hours.',
        'Eligible benefits are issued as per the campaign terms.',
      ],
    },
    faqs: [
      {
        q: 'How do I open an account?',
        a: 'Tap “Open COINSWITCH account” to go to COINSWITCH’s official account-opening page. Registration and KYC are completed directly with COINSWITCH.',
      },
      {
        q: 'How do I claim my benefits?',
        a: 'After your account is active, submit the claim form on this page with your registered mobile number. We verify every request before benefits are issued.',
      },
      {
        q: 'How long does verification take?',
        a: 'Our team reviews requests and gets back to you within 48 hours. COINSWITCH’s own KYC timelines are separate and handled by COINSWITCH.',
      },
      {
        q: 'Where can I access the community?',
        a: 'Join the free Telegram community from any “Join Telegram” button. [[Client to confirm whether COINSWITCH users receive VIP Club access.]]',
      },
      {
        q: 'What if I haven’t received my benefits?',
        a: 'If 48 hours have passed since you submitted the form, message us on WhatsApp with your name and registered mobile number. Never share passwords, OTPs, private keys or recovery phrases.',
      },
    ],
    disclosures: [
      affiliate('COINSWITCH'),
      'COINSWITCH is solely responsible for its products, services, account opening and KYC. [[COINSWITCH’s registration details — to be provided by the platform.]]',
      CRYPTO_RISK,
      VDA_TAX,
      OFFER_TERMS,
      FORM_DATA,
      NOT_ADVICE,
    ],
  },

  /* ───────────────────────────── LEMONN ───────────────────────────── */
  {
    slug: 'lemonn',
    name: 'LEMONN',
    category: 'indian-markets',
    seo: {
      title: `LEMONN × ${BRAND} — Open your account & unlock exclusive offers`,
      description: `Open your LEMONN account through ${BRAND}, join the MBL VIP Trading Club and get the Pro Intraday Course. Terms apply.`,
    },
    directory: {
      summary: 'Exclusive offers, VIP Trading Club and Pro Intraday Course.',
      journey: ['Open account', 'VIP club', 'Pro course'],
    },
    hero: {
      eyebrow: 'Indian Markets',
      headline: 'Make your next market move *count.*',
      sub: 'Open your LEMONN account to unlock exclusive offers, VIP Trading Club access and the Pro Intraday Course.',
      ctaLabel: 'Open LEMONN account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Sign up and complete KYC on LEMONN’s official page.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Join VIP Trading Club',
        body: 'Get live discussion and session updates with the MBL community.',
        action: { kind: 'link', label: 'Join the VIP Club', link: 'vipClub' },
      },
      {
        title: 'Get Pro Intraday Course',
        action: { kind: 'link', label: 'Pro Intraday Course', link: 'proCourse' },
      },
    ],
    offer: {
      heading: 'The current *LEMONN* campaign',
      intro: 'Offer details and eligibility for LEMONN accounts opened through this page.',
      poster: { src: null, alt: 'LEMONN campaign poster', ratio: '4/5' },
      details: [
        { label: 'Offer', value: '[[Offer details — to be confirmed by LEMONN / the client]]' },
        { label: 'Who can claim', value: '[[Eligibility — e.g. new accounts opened via this link]]' },
        { label: 'Validity', value: '[[Campaign start and end dates]]' },
        { label: 'How it’s applied', value: '[[Automatic / on request — to be confirmed]]' },
      ],
    },
    claim: { kind: 'none' },
    faqs: [
      {
        q: 'How do I open an account?',
        a: 'Tap “Open LEMONN account”. You’ll be taken to LEMONN’s official account-opening page, where you complete registration and KYC directly with LEMONN. We never see or ask for your login details.',
      },
      {
        q: 'How do I claim my benefits?',
        a: 'Once your account is active, the current offer applies as described in the campaign details on this page. If a claim step is needed, it will be listed there. If anything is unclear, message us on WhatsApp.',
      },
      {
        q: 'How long does verification take?',
        a: 'Account verification (KYC) is handled by LEMONN and follows its own timelines. For offer queries, our team aims to respond within 48 hours.',
      },
      {
        q: 'Where can I access the VIP community?',
        a: 'Use Step 02 on this page to join the MBL VIP Trading Club. [[Client to confirm whether VIP access requires an account opened via this link.]]',
      },
      {
        q: 'What if I haven’t received my benefits?',
        a: 'Message us on WhatsApp with your name, registered mobile number and the date you opened your account. We’ll check and update you. Never share passwords or OTPs.',
      },
    ],
    disclosures: [
      affiliate('LEMONN'),
      'LEMONN is solely responsible for its products, services, account opening and KYC. [[LEMONN’s regulatory registration details — to be provided by the platform.]]',
      INDIA_RISK,
      OFFER_TERMS,
      NOT_ADVICE,
    ],
  },

  /* ───────────────────────────── IND Money ───────────────────────────── */
  {
    slug: 'ind',
    name: 'IND Money',
    category: 'indian-markets',
    seo: {
      title: `IND Money × ${BRAND} — Open your account & claim your benefits`,
      description: `Open your IND Money account through ${BRAND}, then submit a short form to claim the benefits available to the community. Terms apply.`,
    },
    directory: {
      summary: 'Community benefits via a quick claim form.',
      journey: ['Open account', 'Claim benefits'],
    },
    hero: {
      eyebrow: 'Indian Markets',
      headline: 'Open. Participate. *Unlock.*',
      sub: 'Open your IND Money account, check your benefits and claim them with one short form.',
      ctaLabel: 'Open IND Money account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Sign up and complete KYC on IND Money’s official page.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Claim your benefits',
        body: 'Fill in a short form. We reply within 48 hours.',
        action: { kind: 'scroll', label: 'Go to claim form', target: 'claim' },
      },
    ],
    offer: {
      heading: 'The current *IND Money* campaign',
      intro: 'Benefits are issued after your request is verified.',
      poster: { src: null, alt: 'IND Money campaign poster', ratio: '16/9' },
      details: [
        { label: 'Offer', value: '[[Offer details — to be confirmed by IND Money / the client]]' },
        { label: 'Who can claim', value: '[[Eligibility rules]]' },
        { label: 'Validity', value: '[[Campaign dates]]' },
      ],
    },
    benefits: {
      heading: 'Benefits for the *community.*',
      intro: 'Available benefits depend on the current campaign and IND Money’s terms. Each request is verified before benefits are issued.',
      items: [
        { title: '[[Benefit one]]', body: '[[Short description and conditions — to be confirmed by IND Money / the client.]]' },
        { title: '[[Benefit two]]', body: '[[Short description and conditions — to be confirmed by IND Money / the client.]]' },
        { title: 'Community access', body: 'Stay close to the live sessions through the free Telegram community. [[Confirm any IND Money-specific community perks.]]' },
      ],
    },
    claim: {
      kind: 'form',
      formId: 'ind-claim',
      heading: 'Claim your *IND Money benefits.*',
      intro: 'Takes under a minute. We only need details to match your IND Money account.',
      nextSteps: [
        'We match your details with IND Money’s records.',
        'Our team reviews your request within 48 hours.',
        'Eligible benefits are issued as per the campaign terms.',
      ],
    },
    faqs: [
      {
        q: 'How do I open an account?',
        a: 'Tap “Open IND Money account” to go to IND Money’s official account-opening page. Registration and KYC are completed directly with IND Money.',
      },
      {
        q: 'How do I claim my benefits?',
        a: 'After your account is active, submit the claim form on this page with your registered mobile number and account reference. We verify every request before benefits are issued.',
      },
      {
        q: 'How long does verification take?',
        a: 'Our team reviews requests and gets back to you within 48 hours. IND Money’s own KYC timelines are separate and handled by IND Money.',
      },
      {
        q: 'Where can I access the VIP community?',
        a: 'Join the free Telegram community from any “Join Telegram” button. [[Client to confirm whether IND Money customers receive VIP Club access.]]',
      },
      {
        q: 'What if I haven’t received my benefits?',
        a: 'If 48 hours have passed since you submitted the form, message us on WhatsApp with your name and registered mobile number. Never share passwords or OTPs.',
      },
    ],
    disclosures: [
      affiliate('IND Money'),
      'IND Money is solely responsible for its products, services, account opening and KYC. [[IND Money’s regulatory registration details — to be provided by the platform.]]',
      INDIA_RISK,
      OFFER_TERMS,
      FORM_DATA,
      NOT_ADVICE,
    ],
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
    description: 'Offers for the Indian stock market.',
  },
};

export function getPartner(slug: string): Partner | undefined {
  return PARTNERS.find((p) => p.slug === slug);
}

export function partnersIn(category: CategoryId): Partner[] {
  return PARTNERS.filter((p) => p.category === category);
}
