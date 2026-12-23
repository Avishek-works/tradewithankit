/**
 * ─────────────────────────────────────────────────────────────
 *  CAMPAIGNS — offers & giveaways shown on the homepage.
 * ─────────────────────────────────────────────────────────────
 * Visibility is automatic:
 *   • status "completed"                         → never shown as live
 *   • startDate in the future                    → shown under "Coming up"
 *   • between startDate and endDate (or no dates) → shown as LIVE NOW
 *   • endDate in the past                        → hidden from live list
 * Status is re-checked in the visitor's browser, so a campaign that ends
 * overnight disappears without a rebuild. When nothing is live, the homepage
 * automatically shows the "No giveaways running right now" state (platform offers stay available).
 *
 * Dates: ISO 8601 with the IST offset, e.g. "2027-01-15T23:59:59+05:30".
 * Posters: brand artwork comes from POSTERS in src/config/assets.ts; for others put a square (1:1) file in
 * /public/images/campaigns/.
 *
 * `sample: true` marks review content built from the brief — replace or delete
 * before launch. It renders a small "Sample" tag while draft markers are on.
 */
import type { PartnerSlug } from '../config/partners';
import { POSTERS } from '../config/assets';

export type CampaignStatus = 'upcoming' | 'live' | 'completed';

export interface Campaign {
  id: string;
  title: string;
  partner: PartnerSlug | null;
  description: string;
  status: CampaignStatus;
  startDate: string | null;
  endDate: string | null;
  poster: { src: string | null; srcset?: string; alt: string };
  images?: { src: string; alt: string }[];
  video?: { youtubeId?: string; src?: string } | null;
  cta: { label: string; href: string };
  eligibility: string[];
  termsHref?: string | null;
  visible?: boolean;
  sample?: boolean;
}

export const CAMPAIGNS: Campaign[] = [
  {
    id: 'elefin-gold-btc',
    title: 'Gold & BTC benefits with ELEFIN',
    partner: 'elefin',
    description:
      'Open an ELEFIN account, complete the eligible deposit and claim gold-related, BTC-related and MBL VIP Club benefits.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS.elefin,
    cta: { label: 'View offer', href: '/partners/elefin' },
    eligibility: ['Minimum deposit 50$ [[subject to campaign terms]]', 'Account opened via the link on this site', 'Verification required'],
    termsHref: '/partners/elefin#conditions',
    sample: true,
  },
  {
    id: 'shark-first-trade',
    title: 'First-trade benefits on SHARK EXCHANGE',
    partner: 'shark-exchange',
    description:
      'Open your SHARK EXCHANGE account, complete a qualifying first trade and claim your benefits through a quick manual review.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS['shark-exchange'],
    cta: { label: 'View offer', href: '/partners/shark-exchange' },
    eligibility: ['Qualifying first trade [[terms TBC]]', 'Manual claim form', 'Reviewed within 48 hours'],
    termsHref: '/partners/shark-exchange#offer',
    sample: true,
  },
  // The three below restate the client's own posters.
  {
    id: 'coinswitch-first-trade',
    title: '1 trade. 3 free benefits.',
    partner: 'coinswitch',
    description:
      'Sign up on COINSWITCH using our link, complete KYC and place your first trade. Benefits: Gold & Crypto Trading Course, US Stocks VIP Club and MRR Indicator.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS.coinswitch,
    cta: { label: 'View offer', href: '/partners/coinswitch' },
    eligibility: ['Account opened via the link on this site', 'KYC completed', 'First trade placed'],
    termsHref: '/partners/coinswitch#offer',
  },
  {
    id: 'lemonn-first-trade',
    title: 'Free trading benefits with LEMONN',
    partner: 'lemonn',
    description:
      'Open a LEMONN account via our link, complete KYC and place your first F&O trade. Benefits: Pro Intraday Trading Course, MRR Indicator and VIP Trading Club.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS.lemonn,
    cta: { label: 'View offer', href: '/partners/lemonn' },
    eligibility: ['Account opened via the link on this site', 'KYC completed', 'First F&O trade placed'],
    termsHref: '/partners/lemonn#offer',
  },
  {
    id: 'ind-first-trade',
    title: 'Free trading benefits with IND Money',
    partner: 'ind',
    description:
      'Open an IND Money account via our link, complete KYC and place your first F&O trade. Benefits: Pro Intraday Trading Course, MRR Indicator and VIP Trading Club.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS.ind,
    cta: { label: 'View offer', href: '/partners/ind' },
    eligibility: ['Account opened via the link on this site', 'KYC completed', 'First F&O trade placed'],
    termsHref: '/partners/ind#offer',
  },
  /*
   * Example of an upcoming campaign (hidden until filled in):
   * {
   *   id: 'community-giveaway-jan',
   *   title: 'Community giveaway',
   *   partner: null,
   *   description: '…',
   *   status: 'upcoming',
   *   startDate: '2027-01-10T10:00:00+05:30',
   *   endDate: '2027-01-20T23:59:59+05:30',
   *   poster: { src: '/images/campaigns/community-giveaway.jpg', alt: '…' },
   *   cta: { label: 'Join Telegram for details', href: 'telegram' },
   *   eligibility: ['…'],
   * },
   */
];
