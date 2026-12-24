/**
 * ─────────────────────────────────────────────────────────────
 *  CAMPAIGNS — offers & giveaways (homepage section and /offers).
 * ─────────────────────────────────────────────────────────────
 * Visibility is automatic:
 *   • status "completed"                         → never shown as live
 *   • startDate in the future                    → shown under "Coming up"
 *   • between startDate and endDate              → shown as LIVE NOW
 *   • status "live" without any date              → a standing brand offer, shown under "Current offers"
 *   • endDate in the past                        → hidden from live list
 * Status is re-checked in the visitor's browser, so a campaign that ends
 * overnight disappears without a rebuild.
 *
 * HOMEPAGE: the "Offers & Giveaways" section shows only campaigns that are LIVE NOW, i.e. running with a startDate
 * and/or endDate. With none, the whole section is hidden. To show a campaign there, give it dates (a past startDate
 * alone is enough for an open-ended one). Campaigns without dates stay on /offers and their brand pages only.
 *
 * Dates: ISO 8601 with the IST offset, e.g. "2027-01-15T23:59:59+05:30".
 * Posters: brand artwork comes from POSTERS in src/config/assets.ts; for others put a square (1:1) file in
 * /public/images/campaigns/.
 */
import { ELEFIN_MIN_DEPOSIT, type PartnerSlug } from '../config/partners';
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
  /** null = no artwork yet: the brand logo is shown instead. */
  poster: { src: string | null; srcset?: string; alt: string } | null;
  images?: { src: string; alt: string }[];
  video?: { youtubeId?: string; src?: string } | null;
  cta: { label: string; href: string };
  /** How to qualify — listed on /offers. */
  eligibility: string[];
  visible?: boolean;
}

/**
 * Order: Gold & Crypto, then Indian markets (client-specified). The poster campaigns restate the client's own
 * posters; Upstox restates its brand page. None has confirmed dates, so they show as "Current offers":
 * add startDate / endDate to move one to "Live now", "Coming up" or "Previous giveaways" automatically.
 */
export const CAMPAIGNS: Campaign[] = [
  {
    id: 'coinswitch-first-trade',
    title: '1 trade. 3 free benefits.',
    partner: 'coinswitch',
    description: 'Gold & Crypto Trading Course, US Stocks VIP Club and MRR Indicator, free after your first trade on CoinSwitch.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS.coinswitch,
    cta: { label: 'View CoinSwitch offer', href: '/partners/coinswitch' },
    eligibility: ['Sign up on CoinSwitch using our link', 'Complete KYC and place your first trade', 'Verify your registered mobile and user ID on the offer page'],
  },
  {
    id: 'elefin-gold-btc',
    title: 'Gold & BTC VIP Club with ELEFIN',
    partner: 'elefin',
    description: 'Free Gold & BTC VIP Club access when you open an ELEFIN account and make the eligible deposit.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS.elefin,
    cta: { label: 'View ELEFIN offer', href: '/partners/elefin' },
    eligibility: ['Open an ELEFIN account using our link', `Deposit at least ${ELEFIN_MIN_DEPOSIT}`, 'Send your registered email to @MBLGoldBot on Telegram'],
  },
  {
    id: 'shark-first-trade',
    title: 'Crypto Trading VIP Club with SHARK Exchange',
    partner: 'shark-exchange',
    description: 'Unlock the Crypto Trading VIP Club after your first trade on SHARK Exchange.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS['shark-exchange'],
    cta: { label: 'View SHARK Exchange offer', href: '/partners/shark-exchange' },
    eligibility: ['Sign up on SHARK Exchange using our link', 'Complete your first trade', 'Submit the claim form; we reply within 48 hours'],
  },
  {
    id: 'upstox-first-trade',
    title: 'Claim your Upstox benefits',
    partner: 'upstox',
    description: 'Open an Upstox account through our link and request your benefits with one short form.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS.upstox,
    cta: { label: 'View Upstox offer', href: '/partners/upstox' },
    eligibility: ['Open an Upstox account using our link and complete KYC', 'Complete your first F&O trade', 'Submit the claim form; we reply within 48 hours'],
  },
  {
    id: 'lemonn-first-trade',
    title: 'Free trading benefits with LEMONN',
    partner: 'lemonn',
    description: 'Pro Intraday Trading Course, MRR Indicator and VIP Trading Club, free after your first F&O trade on LEMONN.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS.lemonn,
    cta: { label: 'View LEMONN offer', href: '/partners/lemonn' },
    eligibility: ['Open a LEMONN account via our link', 'Complete KYC and place your first F&O trade', 'Get the course and join the VIP Club from the offer page'],
  },
  {
    id: 'ind-first-trade',
    title: 'Free trading benefits with INDmoney',
    partner: 'ind',
    description: 'Pro Intraday Trading Course, MRR Indicator and VIP Trading Club, free after your first F&O trade on INDmoney.',
    status: 'live',
    startDate: null,
    endDate: null,
    poster: POSTERS.ind,
    cta: { label: 'View INDmoney offer', href: '/partners/ind' },
    eligibility: ['Open an INDmoney account via our link', 'Complete KYC and place your first F&O trade', 'Submit the claim form; we reply within 48 hours'],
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
