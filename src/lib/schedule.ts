/**
 * Live-session schedule maths (pure — used by the hero board, easy to test).
 * India has no daylight saving, so IST is always UTC+5:30: shifting the epoch by 330 minutes and
 * reading UTC fields gives the correct IST wall clock whatever the visitor's own time zone is.
 */
const IST_OFFSET_MS = 330 * 60_000;
const DAY = 86_400;

export interface ScheduleWindow {
  /** ISO weekdays with a session: 1 = Monday … 7 = Sunday. */
  weekdays: readonly number[];
  /** Minutes after midnight, IST. */
  start: number;
  end: number;
}

export type ScheduleState = {
  /** Current ISO weekday and second of the day, in IST. */
  dow: number;
  secondOfDay: number;
} & ({ phase: 'live' } | { phase: 'next'; secondsLeft: number; daysAhead: number } | { phase: 'none' });

export function scheduleState(w: ScheduleWindow, now: number = Date.now()): ScheduleState {
  const d = new Date(now + IST_OFFSET_MS);
  const dow = d.getUTCDay() || 7;
  const secondOfDay = d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds();
  const start = w.start * 60;
  const at = { dow, secondOfDay };

  if (w.weekdays.includes(dow) && secondOfDay >= start && secondOfDay < w.end * 60) return { ...at, phase: 'live' };

  for (let i = 0; i <= 7; i++) {
    const day = ((dow - 1 + i) % 7) + 1;
    if (!w.weekdays.includes(day) || (i === 0 && secondOfDay >= start)) continue;
    return { ...at, phase: 'next', secondsLeft: i * DAY + start - secondOfDay, daysAhead: i };
  }
  return { ...at, phase: 'none' };
}

/** 74538 → "20h 42m 18s" · 180000 → "2d 02h 00m 00s" · 45 → "45s" */
export function formatCountdown(seconds: number): string {
  const parts: [number, string][] = [
    [Math.floor(seconds / DAY), 'd'],
    [Math.floor(seconds / 3600) % 24, 'h'],
    [Math.floor(seconds / 60) % 60, 'm'],
    [seconds % 60, 's'],
  ];
  const first = Math.max(0, parts.findIndex(([v]) => v > 0));
  const shown = seconds > 0 ? parts.slice(first) : parts.slice(3);
  return shown.map(([v, u], i) => `${i ? String(v).padStart(2, '0') : v}${u}`).join(' ');
}
