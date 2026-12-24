/**
 * ─────────────────────────────────────────────────────────────
 *  CONTESTS & GIVEAWAYS (homepage section and the Contest & Giveaways page, /offers).
 * ─────────────────────────────────────────────────────────────
 * Only real contests and giveaways go here. Brand offers (CoinSwitch, ELEFIN, …) are NOT contests: they live in
 * src/config/partners.ts and on their own pages.
 *
 * Status is worked out from the dates and re-checked in the visitor's browser, so no rebuild is needed when a
 * contest starts or ends:
 *   • running (status "live", inside its dates) → "Live now", on the homepage and the contest page
 *   • startDate in the future                   → "Coming up", contest page only
 *   • endDate passed, or status "completed"     → "Previous contests", contest page only
 * With no live contest the homepage section is hidden and the contest page says "No Live Contests Right Now".
 *
 * Dates: ISO 8601 with the IST offset, e.g. "2027-01-15T23:59:59+05:30".
 * Posters: put a square (1:1) file in /public/images/campaigns/.
 */
import type { PartnerSlug } from '../config/partners';

export type CampaignStatus = 'upcoming' | 'live' | 'completed';

export interface Campaign {
  id: string;
  title: string;
  partner: PartnerSlug | null;
  description: string;
  status: CampaignStatus;
  startDate: string | null;
  endDate: string | null;
  /** null = no artwork: the brand logo is shown if the contest has a partner. */
  poster: { src: string | null; srcset?: string; alt: string } | null;
  images?: { src: string; alt: string }[];
  video?: { youtubeId?: string; src?: string } | null;
  cta: { label: string; href: string };
  /** How to qualify — listed on /offers. */
  eligibility: string[];
  visible?: boolean;
}

/** Empty: there is no live, upcoming or past contest (client, December 2026). */
export const CAMPAIGNS: Campaign[] = [
  /*
   * Example (copy, uncomment and fill in with real details):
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
