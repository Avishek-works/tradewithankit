/**
 * Pure campaign-status logic. Used at build time AND in the browser
 * (src/scripts/campaigns.ts) so visibility stays correct without a rebuild.
 */
export type CampaignStatus = 'upcoming' | 'live' | 'completed';

export interface StatusInput {
  status: CampaignStatus;
  startDate: string | null;
  endDate: string | null;
}

export function effectiveStatus(c: StatusInput, now: number = Date.now()): CampaignStatus {
  if (c.status === 'completed') return 'completed';
  const start = c.startDate ? Date.parse(c.startDate) : NaN;
  const end = c.endDate ? Date.parse(c.endDate) : NaN;
  if (!Number.isNaN(end) && now > end) return 'completed';
  if (!Number.isNaN(start) && now < start) return 'upcoming';
  if (Number.isNaN(start) && c.status === 'upcoming') return 'upcoming';
  return 'live';
}

const fmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatCampaignDate(iso: string | null): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : fmt.format(t);
}

/** A live campaign counts as "Live now" only when it has confirmed dates; otherwise it is a standing "Current offer". */
export type CampaignGroup = CampaignStatus | 'current';
export const groupOf = (status: CampaignStatus, startDate: string | null, endDate: string | null): CampaignGroup =>
  status === 'live' && !startDate && !endDate ? 'current' : status;

/**
 * The homepage "Offers & Giveaways" section shows only campaigns that are running right now with a confirmed start
 * and/or end date. Standing brand offers (no dates), upcoming and ended campaigns never count as live there.
 */
export const isLiveNow = (c: StatusInput, now: number = Date.now()): boolean =>
  groupOf(effectiveStatus(c, now), c.startDate, c.endDate) === 'live';

export const GROUP_UI: Record<CampaignGroup, { label: string; cls: string }> = {
  live: { label: 'Live now', cls: 'tag tag--live' },
  current: { label: 'Current offer', cls: 'tag tag--gold' },
  upcoming: { label: 'Upcoming', cls: 'tag tag--soon' },
  completed: { label: 'Ended', cls: 'tag tag--ended' },
};

/** One short, honest date line for a campaign — shared by the server render and the browser. */
export function dateLine(status: CampaignStatus, startDate: string | null, endDate: string | null): string {
  const s = formatCampaignDate(startDate);
  const e = formatCampaignDate(endDate);
  if (status === 'upcoming') return s ? `Starts ${s}` : 'Starting soon';
  if (status === 'completed') return e ? `Ended ${e}` : 'This offer has ended';
  return e ? `Valid until ${e}` : '';
}
