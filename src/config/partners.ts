/**
 * ─────────────────────────────────────────────────────────────
 *  PARTNERS — all brand-page content lives here.
 * ─────────────────────────────────────────────────────────────
 * Formatting helpers available in any string:
 *   *word*          → gold accent (headlines)
 *   [[text]]        → visible "to be confirmed" placeholder for client input
 *
 * CLIENT INSTRUCTION: the ELEFIN, SHARK EXCHANGE, LEMONN and IND Money pages use the EXACT
 * content and flows of the existing Market Breakout Live (MBL) brand pages — offer details,
 * benefits, conditions, claim procedures, FAQs and disclosures are copied verbatim from
 * MBL's src/config/partners.ts. Do not rewrite them; change them only when MBL's change.
 * (Only deviation: a duplicated word in ELEFIN's SEO description was fixed.)
 * COINSWITCH follows the IND Money page structure and claim flow; everything specific to it
 * is a [[placeholder]] until the client supplies it.
 * The single site-specific line is NOT_ADVICE: the client-confirmed Trade with Ankit disclaimer.
 *
 * Partner URLs live in src/config/links.ts; logos in brands.ts; posters in assets.ts.
 * Trade with Srujan: same file without the COINSWITCH entry.
 */
import { FOUNDER } from './founder';
import { POSTERS, type ImageAsset } from './assets';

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
  steps: PartnerStep[];
  offer: {
    heading: string;
    intro: string;
    poster: { src: string | null; alt: string; ratio: '4/5' | '1/1' | '16/9'; placeholder: boolean };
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

/** Poster slot from the asset list (placeholder file until the client's artwork arrives). */
function poster(asset: ImageAsset, alt: string): Partner['offer']['poster'] {
  const ratio = asset.width > asset.height ? '16/9' : asset.width === asset.height ? '1/1' : '4/5';
  return { src: asset.src, alt, ratio, placeholder: asset.placeholder };
}

/** ELEFIN campaign condition — change here and it updates everywhere. */
export const ELEFIN_MIN_DEPOSIT = '50$';

export const INDIA_RISK =
  'Investments in the securities market are subject to market risks. Read all the related documents carefully before investing.';
export const CRYPTO_RISK =
  'Crypto products and NFTs are unregulated and can be highly risky. There may be no regulatory recourse for any loss from such transactions.';
/** Client-confirmed disclaimer (Ankit's channel description) — replaces MBL's own "not advice" line. */
const NOT_ADVICE = FOUNDER.disclaimer;
const OFFER_TERMS =
  'Offers and benefits are subject to the platform’s terms, eligibility checks and availability, are not guaranteed, and may be changed or withdrawn without notice.';
const OVERSEAS =
  'Residents of India should make sure any transfer to an overseas platform complies with applicable law, including FEMA and the RBI’s Liberalised Remittance Scheme, and may refer to the RBI’s Alert List of unauthorised forex trading platforms.';

export const PARTNERS: Partner[] = [
  /* ───────────────────────────── ELEFIN (MBL content) ───────────────────────────── */
  {
    slug: 'elefin',
    name: 'ELEFIN',
    category: 'gold-crypto',
    seo: {
      title: 'ELEFIN × MBL — Gold & crypto MBL benefits',
      description:
        'Open your ELEFIN account through Market Breakout Live, complete the eligible deposit and claim MBL benefits via Telegram. Eligibility and risk disclosures apply.',
    },
    directory: {
      summary: 'Gold and BTC benefits with MBL VIP Club access.',
      journey: ['Open account', `Deposit ${ELEFIN_MIN_DEPOSIT}+`, 'Claim on Telegram'],
    },
    hero: {
      eyebrow: 'Gold & Crypto',
      headline: 'Explore a world *beyond the markets.*',
      sub: 'Open an ELEFIN account for gold and crypto, make the eligible deposit and claim your MBL benefits.',
      ctaLabel: 'Open ELEFIN account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Register and verify on ELEFIN’s official page.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Make Your Deposit',
        body: `Minimum deposit ${ELEFIN_MIN_DEPOSIT}. Read the conditions first — a deposit alone may not qualify.`,
        action: { kind: 'scroll', label: 'Read the conditions', target: 'conditions' },
      },
      {
        title: 'Claim Gold & BTC VIP Club',
        body: 'Message MBL on Telegram to claim your gold, BTC and VIP benefits.',
        action: { kind: 'link', label: 'Claim on Telegram', link: 'telegramClaims' },
      },
    ],
    offer: {
      heading: 'The current *ELEFIN × MBL* campaign',
      intro: 'The conditions below apply to every claim.',
      poster: poster(POSTERS.elefin, 'ELEFIN × MBL campaign poster'),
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
        'Deposit must be made into an ELEFIN account opened through MBL’s link. [[Confirm]]',
        '[[Whether the deposit must be maintained, and for how long.]]',
        '[[Eligible countries / regions.]]',
        '[[Campaign start and end dates.]]',
        'Benefits are subject to verification by ELEFIN and MBL and are not guaranteed.',
      ],
    },
    claim: {
      kind: 'telegram',
      heading: 'How claiming *works.*',
      intro: 'Claims for ELEFIN are handled personally by the MBL team on Telegram.',
      steps: [
        'Message MBL on Telegram using the button below.',
        'Share your ELEFIN account ID and the email or mobile used to register. [[Confirm required details]]',
        'If asked, share a screenshot of your deposit confirmation — hide any balances or personal data you don’t need to share.',
        'We verify with ELEFIN and confirm your eligible benefits.',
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
        a: 'Message MBL on Telegram with your ELEFIN account details. After verification, eligible benefits are issued under the campaign terms.',
      },
      {
        q: 'How long does verification take?',
        a: 'Our team aims to respond within 48 hours. Verification with ELEFIN may occasionally take longer.',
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
      'MBL has an affiliate arrangement with ELEFIN and may receive compensation when you register or deposit using links on this page.',
      'ELEFIN is an international platform. [[ELEFIN’s regulatory status and jurisdiction — to be provided by the platform.]] It may not be regulated by Indian authorities, and Indian investor-protection mechanisms may not apply.',
      OVERSEAS,
      CRYPTO_RISK,
      'Trading gold, crypto and leveraged products carries a high risk of loss. Never trade with money you cannot afford to lose.',
      OFFER_TERMS,
      NOT_ADVICE,
    ],
  },

  /* ───────────────────────────── SHARK EXCHANGE (MBL content) ───────────────────────────── */
  {
    slug: 'shark-exchange',
    name: 'SHARK EXCHANGE',
    category: 'gold-crypto',
    seo: {
      title: 'SHARK EXCHANGE × MBL — First-trade MBL benefits',
      description:
        'Open your SHARK EXCHANGE account through Market Breakout Live, complete your first qualifying trade and claim your MBL benefits with a short form. Risk disclosures apply.',
    },
    directory: {
      summary: 'Explore trading benefits and available MBL offers.',
      journey: ['Open account', 'First trade', 'Claim benefits'],
    },
    hero: {
      eyebrow: 'Gold & Crypto',
      headline: 'Make your *first move.*',
      sub: 'Open your SHARK EXCHANGE account, complete your first trade and claim your MBL benefits.',
      ctaLabel: 'Open SHARK EXCHANGE account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Register and verify on the official page.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Complete your first trade',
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
      heading: 'The current *SHARK EXCHANGE × MBL* campaign',
      intro: 'Benefits are issued after your first trade is verified.',
      poster: poster(POSTERS['shark-exchange'], 'SHARK EXCHANGE × MBL campaign poster'),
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
        a: 'Join the free MBL Telegram community from any “Join Telegram” button. [[Client to confirm whether SHARK EXCHANGE users receive VIP club access.]]',
      },
      {
        q: 'What if I haven’t received my benefits?',
        a: 'If 48 hours have passed since you submitted the form, message us on WhatsApp with your name and exchange account ID. Never share passwords, OTPs, private keys or recovery phrases.',
      },
    ],
    disclosures: [
      'MBL has an affiliate arrangement with SHARK EXCHANGE and may receive compensation when you register or trade using links on this page.',
      'SHARK EXCHANGE is an international platform. [[Regulatory status, registrations and jurisdiction — to be provided by the platform.]] It may not be regulated by Indian authorities, and Indian investor-protection mechanisms may not apply.',
      CRYPTO_RISK,
      'Gains on virtual digital assets may be subject to tax in India. Consult a qualified tax adviser.',
      OVERSEAS,
      OFFER_TERMS,
      NOT_ADVICE,
    ],
  },

  /* ──────────────── COINSWITCH (IND Money structure; specifics pending) ──────────────── */
  {
    slug: 'coinswitch',
    name: 'COINSWITCH',
    category: 'gold-crypto',
    seo: {
      title: `COINSWITCH × ${FOUNDER.brand} — Open your account & claim your benefits`,
      description: `Open your COINSWITCH account through ${FOUNDER.brand}, explore the benefits available to the community and submit your details to request them. Terms apply.`,
    },
    directory: {
      summary: 'Explore available crypto benefits and account-opening offers.',
      journey: ['Open account', 'Complete steps', 'Verify → VIP'],
    },
    hero: {
      eyebrow: 'Gold & Crypto',
      headline: 'Open. Participate. *Unlock.*',
      sub: 'Open your COINSWITCH account, check your benefits and claim them with one short form.',
      ctaLabel: 'Open COINSWITCH account',
    },
    steps: [
      {
        title: 'Open account',
        body: 'Sign up and complete KYC on COINSWITCH’s official page.',
        action: { kind: 'account', label: 'Open account' },
      },
      {
        title: 'Verify your campaign steps',
        body: 'Enter your registered mobile and COINSWITCH user ID. We check your campaign status automatically.',
        action: { kind: 'scroll', label: 'Go to verification', target: 'claim' },
      },
      {
        title: 'Unlock VIP access',
        body: 'Once your steps are confirmed, you get a personal, one-time invite to the VIP Telegram group.',
        action: { kind: 'scroll', label: 'Verify now', target: 'claim' },
      },
    ],
    offer: {
      heading: `The current *COINSWITCH × ${FOUNDER.brand}* campaign`,
      intro: 'Benefits are issued after your request is verified.',
      poster: poster(POSTERS.coinswitch, `COINSWITCH × ${FOUNDER.brand} campaign poster`),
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
        { title: 'Community access', body: 'Stay close to the live sessions through the free Telegram community. [[Confirm any COINSWITCH-specific community perks.]]' },
      ],
    },
    claim: {
      kind: 'form',
      formId: 'coinswitch-claim',
      heading: 'Verify & unlock *VIP access.*',
      intro: 'Takes under a minute. We match your registered mobile and COINSWITCH user ID with the campaign data.',
      nextSteps: [
        'We check your details against the campaign data straight away.',
        'Completed: you get a personal, one-time invite to the VIP Telegram group.',
        'Not found yet: the data may take time to update — check again after 24 hours.',
      ],
    },
    faqs: [
      {
        q: 'How do I open an account?',
        a: 'Tap “Open COINSWITCH account” to go to COINSWITCH’s official account-opening page. Registration and KYC are completed directly with COINSWITCH. [[Account-opening link to be supplied.]]',
      },
      {
        q: 'How do I claim my benefits?',
        a: 'After your account is active and you have completed the campaign steps, submit the form on this page with your registered mobile number and COINSWITCH user ID. Both must match the same campaign record.',
      },
      {
        q: 'How long does verification take?',
        a: 'Verification runs as soon as you submit. Campaign data may take some time to update — if your details are not found yet, check again after 24 hours from your first attempt. COINSWITCH’s own KYC timelines are separate and handled by COINSWITCH.',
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
      '[[Affiliate arrangement with COINSWITCH — to be confirmed by the client.]] We may receive compensation when you open an account using links on this page.',
      'COINSWITCH is solely responsible for its products, services, account opening and KYC. [[COINSWITCH’s regulatory registration details — to be provided by the platform.]]',
      CRYPTO_RISK,
      'Gains on virtual digital assets may be subject to tax in India. Consult a qualified tax adviser.',
      OFFER_TERMS,
      'Details submitted through this page are used only to verify and process your benefit request. See our Privacy Policy.',
      NOT_ADVICE,
    ],
  },

  /* ───────────────────────────── LEMONN (MBL content) ───────────────────────────── */
  {
    slug: 'lemonn',
    name: 'LEMONN',
    category: 'indian-markets',
    seo: {
      title: 'LEMONN × MBL — Open your account & unlock exclusive offers',
      description:
        'Open your LEMONN account through Market Breakout Live, unlock current MBL exclusive offers and join the MBL VIP Trading Club. Terms apply.',
    },
    directory: {
      summary: 'Exclusive offers, VIP Trading Club and Pro Intraday Course.',
      journey: ['Open account', 'VIP club', 'Pro course'],
    },
    hero: {
      eyebrow: 'Indian Markets',
      headline: 'Make your next market move *count.*',
      sub: 'Open your LEMONN account through MBL to unlock exclusive offers and VIP Trading Club access.',
      ctaLabel: 'Open LEMONN account',
    },
    steps: [
      {
        title: 'Open Account',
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
      heading: 'The current *LEMONN × MBL* campaign',
      intro: 'Offer details and eligibility for LEMONN accounts opened through MBL.',
      poster: poster(POSTERS.lemonn, 'LEMONN × MBL campaign poster'),
      details: [
        { label: 'Offer', value: '[[Offer details — to be confirmed by LEMONN / MBL]]' },
        { label: 'Who can claim', value: '[[Eligibility — e.g. new accounts opened via MBL link]]' },
        { label: 'Validity', value: '[[Campaign start and end dates]]' },
        { label: 'How it’s applied', value: '[[Automatic / on request — to be confirmed]]' },
      ],
    },
    claim: { kind: 'none' },
    faqs: [
      {
        q: 'How do I open an account?',
        a: 'Tap “Open LEMONN account”. You’ll be taken to LEMONN’s official account-opening page, where you complete registration and KYC directly with LEMONN. MBL never sees or asks for your login details.',
      },
      {
        q: 'How do I claim my benefits?',
        a: 'Once your account is active, the current offer applies as described in the campaign details on this page. If a claim step is needed, it will be listed there. If anything is unclear, message us on WhatsApp.',
      },
      {
        q: 'How long does verification take?',
        a: 'Account verification (KYC) is handled by LEMONN and follows its own timelines. For MBL offer queries, our team aims to respond within 48 hours.',
      },
      {
        q: 'Where can I access the VIP community?',
        a: 'Use Step 02 on this page to join the MBL VIP Trading Club. [[Client to confirm whether VIP access requires an account opened via MBL.]]',
      },
      {
        q: 'What if I haven’t received my benefits?',
        a: 'Message MBL support on WhatsApp with your name, registered mobile number and the date you opened your account. We’ll check with LEMONN and update you. Never share passwords or OTPs.',
      },
    ],
    disclosures: [
      'MBL has an affiliate arrangement with LEMONN and may receive compensation when you open an account using links on this page.',
      'LEMONN is solely responsible for its products, services, account opening and KYC. [[LEMONN’s regulatory registration details — to be provided by the platform.]]',
      INDIA_RISK,
      OFFER_TERMS,
      NOT_ADVICE,
    ],
  },

  /* ───────────────────────────── IND Money (MBL content) ───────────────────────────── */
  {
    slug: 'ind',
    name: 'IND Money',
    category: 'indian-markets',
    seo: {
      title: 'IND Money × MBL — Open your account & claim your MBL benefits',
      description:
        'Open your IND Money account through Market Breakout Live, explore the benefits available to the MBL community and submit your details to request them. Terms apply.',
    },
    directory: {
      summary: 'Community benefits via a quick claim form.',
      journey: ['Open account', 'Claim benefits', 'Join community'],
    },
    hero: {
      eyebrow: 'Indian Markets',
      headline: 'Open. Participate. *Unlock.*',
      sub: 'Open your IND Money account, check your MBL benefits and claim them with one short form.',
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
      {
        title: 'Join the community',
        body: 'Learn and discuss with the free MBL Telegram community.',
        action: { kind: 'link', label: 'Join Telegram', link: 'telegram' },
      },
    ],
    offer: {
      heading: 'The current *IND Money × MBL* campaign',
      intro: 'Benefits are issued after your request is verified.',
      poster: poster(POSTERS.ind, 'IND Money × MBL campaign poster'),
      details: [
        { label: 'Offer', value: '[[Offer details — to be confirmed by IND Money / MBL]]' },
        { label: 'Who can claim', value: '[[Eligibility rules]]' },
        { label: 'Validity', value: '[[Campaign dates]]' },
      ],
    },
    benefits: {
      heading: 'Benefits for the *MBL community.*',
      intro: 'Available benefits depend on the current campaign and IND Money’s terms. Each request is verified before benefits are issued.',
      items: [
        { title: '[[Benefit one]]', body: '[[Short description and conditions — to be confirmed by IND Money / MBL.]]' },
        { title: '[[Benefit two]]', body: '[[Short description and conditions — to be confirmed by IND Money / MBL.]]' },
        { title: 'MBL community access', body: 'Stay close to the live desk through the free MBL Telegram community. [[Confirm any IND Money-specific community perks.]]' },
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
        a: 'After your account is active and you have completed the campaign steps, submit the form on this page with your registered mobile number and COINSWITCH user ID. Both must match the same campaign record.',
      },
      {
        q: 'How long does verification take?',
        a: 'Our team reviews requests and gets back to you within 48 hours. IND Money’s own KYC timelines are separate and handled by IND Money.',
      },
      {
        q: 'Where can I access the VIP community?',
        a: 'Join the free MBL Telegram community from any “Join Telegram” button. [[Client to confirm whether IND Money customers receive VIP club access.]]',
      },
      {
        q: 'What if my details still can’t be found?',
        a: 'If verification still can’t find your record 24 hours after your first attempt, message us on WhatsApp with your name and registered mobile number. Never share passwords or OTPs.',
      },
    ],
    disclosures: [
      'MBL has an affiliate arrangement with IND Money and may receive compensation when you open an account using links on this page.',
      'IND Money is solely responsible for its products, services, account opening and KYC. [[IND Money’s regulatory registration details — to be provided by the platform.]]',
      INDIA_RISK,
      OFFER_TERMS,
      'Details submitted through this page are used only to verify and process your benefit request. See our Privacy Policy.',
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
    description: 'Explore brands for the Indian stock market and their exclusive offers.',
  },
};

export function getPartner(slug: string): Partner | undefined {
  return PARTNERS.find((p) => p.slug === slug);
}

export function partnersIn(category: CategoryId): Partner[] {
  return PARTNERS.filter((p) => p.category === category);
}
