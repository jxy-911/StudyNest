import type { TimeFormatPreference } from '../types/models';

/**
 * Formats minutes since midnight (0..1440) into a clock string.
 * Always defaults to 12-hour AM/PM format where:
 *   0    -> 12:00 AM (midnight)
 *   720  -> 12:00 PM (noon)
 *   1439 -> 11:59 PM
 *   1440 -> 12:00 AM (end-of-day boundary)
 */
export function formatMinutesToTime(
  totalMinutes: number,
  format: TimeFormatPreference = '12h'
): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const minsStr = mins.toString().padStart(2, '0');

  if (format === '24h') {
    return `${hours24.toString().padStart(2, '0')}:${minsStr}`;
  }

  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minsStr} ${period}`;
}

export function formatTimeRange(
  startMinutes: number,
  endMinutes: number,
  format: TimeFormatPreference = '12h'
): string {
  return `${formatMinutesToTime(startMinutes, format)} – ${formatMinutesToTime(endMinutes, format)}`;
}

/**
 * Converts 12-hour picker values into minutes since midnight (0..1439).
 */
export function partsToMinutes(hour12: number, minute: number, period: 'AM' | 'PM'): number {
  const safeHour = Math.max(1, Math.min(12, Math.floor(hour12)));
  const safeMin = Math.max(0, Math.min(59, Math.floor(minute)));
  let hours24 = safeHour % 12;
  if (period === 'PM') hours24 += 12;
  return hours24 * 60 + safeMin;
}

/**
 * Converts minutes since midnight (0..1440) into 12-hour picker components.
 */
export function minutesToParts(totalMinutes: number): {
  hour12: number;
  minute: number;
  period: 'AM' | 'PM';
} {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const period: 'AM' | 'PM' = hours24 >= 12 ? 'PM' : 'AM';
  const hour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return { hour12, minute, period };
}

/**
 * Formats a duration in minutes into a clean human-readable string (e.g. "2h 30m", "45m", "3h").
 */
export function formatDurationMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe === 0) return '0m';
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Formats seconds into timer display (MM:SS or HH:MM:SS).
 */
export function formatClockSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/**
 * Formats seconds into compact duration like "1h 12m" or "18m" or "42s".
 */
export function formatSecondsCompact(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  if (safe < 60) return `${safe}s`;
  return formatDurationMinutes(Math.floor(safe / 60));
}

/**
 * Converts a local Date to YYYY-MM-DD without UTC timezone drift.
 */
export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses YYYY-MM-DD into a local Date at 00:00:00.
 */
export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

/**
 * Adds N calendar days to a YYYY-MM-DD string.
 */
export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateKey(d);
}

/**
 * Returns minutes since midnight for a local Date.
 */
export function getLocalMinutesNow(date: Date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * Returns a human-friendly formatted date like "Saturday, Dec 22".
 */
export function formatReadableDate(dateKey: string, includeYear = false): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  });
}

export function formatShortDate(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function rangesOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA;
}

export function getGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Quiet night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

export function formatIsoTo12hTime(iso: string, format: TimeFormatPreference = '12h'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return formatMinutesToTime(d.getHours() * 60 + d.getMinutes(), format);
}
