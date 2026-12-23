/**
 * Market-hours helpers (pure — safe in browser and server). Times shown to visitors are IST.
 */
const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
const dayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });

/** "3:30 PM IST" for today (IST), "18 Dec, 3:30 PM IST" otherwise. */
export function formatIST(iso: string | number | Date, now: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const t = timeFmt.format(d).toUpperCase();
  const sameDay = dayFmt.format(d) === dayFmt.format(now);
  return sameDay ? `${t} IST` : `${dayFmt.format(d)}, ${t} IST`;
}

/** "18 Dec" in IST. */
export const formatDayIST = (iso: string | number | Date) => dayFmt.format(new Date(iso));

/**
 * Spot gold & silver trade ~24h from Sunday evening to Friday evening (New York time), with a short
 * daily break. Approximated in UTC: closed Fri 22:00 → Sun 22:00 UTC. Good enough to label CLOSE;
 * the timestamp on every tile is what actually tells the visitor how old a price is.
 */
export function metalsOpen(now: Date = new Date()): boolean {
  const d = now.getUTCDay(), h = now.getUTCHours();
  if (d === 6) return false;
  if (d === 5 && h >= 22) return false;
  if (d === 0 && h < 22) return false;
  return true;
}

/** Back-compat alias. */
export const goldOpen = metalsOpen;

const nyParts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });

/**
 * US cash-index session (09:30–16:00 New York, Mon–Fri). Holidays are not modelled: on a US holiday
 * a vendor's own `is_market_open` flag (used when present) takes precedence.
 */
export function usSessionOpen(now: Date = new Date()): boolean {
  const parts = Object.fromEntries(nyParts.formatToParts(now).map((p) => [p.type, p.value]));
  if (parts.weekday === 'Sat' || parts.weekday === 'Sun') return false;
  const m = Number(parts.hour) * 60 + Number(parts.minute);
  return m >= 570 && m < 960;
}
