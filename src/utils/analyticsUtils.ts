import type {
  Chapter,
  FocusSessionRecord,
  PlannedSession,
  Subject,
} from '../types/models';
import { DAY_NAMES } from './constants';
import { getWeekdayIndex } from './scheduleUtils';
import { addDaysToDateKey, formatShortDate, toLocalDateKey } from './timeUtils';

export type AnalyticsScope = 'self_study' | 'total_academic';

function matchesScope(
  category: FocusSessionRecord['category'] | PlannedSession['category'],
  scope: AnalyticsScope
): boolean {
  if (scope === 'total_academic') return true;
  return category === 'independent_study' || category === 'model_test';
}

export interface DailyStats {
  plannedMinutes: number;
  actualFocusedMinutes: number;
  modelTestMinutes: number;
  onlineClassMinutes: number;
  teacherSessionMinutes: number;
  completedSessions: number;
  remainingSessions: number;
}

export function computeDailyStats(
  dateKey: string,
  plannedSessions: PlannedSession[],
  focusRecords: FocusSessionRecord[],
  scope: AnalyticsScope
): DailyStats {
  const dayPlanned = plannedSessions.filter((s) => s.date === dateKey);
  const dayFocus = focusRecords.filter((r) => r.date === dateKey);

  const plannedMinutes = dayPlanned
    .filter((s) => matchesScope(s.category, scope))
    .reduce((sum, s) => sum + s.expectedMinutes, 0);

  const actualFocusedSeconds = dayFocus
    .filter((r) => matchesScope(r.category, scope))
    .reduce((sum, r) => sum + r.focusedSeconds, 0);

  const modelTestSeconds = dayFocus
    .filter((r) => r.category === 'model_test')
    .reduce((sum, r) => sum + r.focusedSeconds, 0);

  const onlineClassSeconds = dayFocus
    .filter((r) => r.category === 'online_class')
    .reduce((sum, r) => sum + r.focusedSeconds, 0);

  const teacherSessionSeconds = dayFocus
    .filter((r) => r.category === 'teacher_session')
    .reduce((sum, r) => sum + r.focusedSeconds, 0);

  const completedSessions = dayPlanned.filter((s) => s.status === 'completed').length;
  const remainingSessions = dayPlanned.filter((s) => s.status === 'planned').length;

  return {
    plannedMinutes,
    actualFocusedMinutes: Math.round(actualFocusedSeconds / 60),
    modelTestMinutes: Math.round(modelTestSeconds / 60),
    onlineClassMinutes: Math.round(onlineClassSeconds / 60),
    teacherSessionMinutes: Math.round(teacherSessionSeconds / 60),
    completedSessions,
    remainingSessions,
  };
}

export function computeWeeklyBarData(
  weekDates: string[],
  plannedSessions: PlannedSession[],
  focusRecords: FocusSessionRecord[],
  scope: AnalyticsScope
) {
  return weekDates.map((dateKey) => {
    const wd = getWeekdayIndex(dateKey);
    const plannedMins = plannedSessions
      .filter((s) => s.date === dateKey && matchesScope(s.category, scope))
      .reduce((sum, s) => sum + s.expectedMinutes, 0);
    const actualSecs = focusRecords
      .filter((r) => r.date === dateKey && matchesScope(r.category, scope))
      .reduce((sum, r) => sum + r.focusedSeconds, 0);

    return {
      dateKey,
      day: DAY_NAMES[wd].short,
      fullDay: DAY_NAMES[wd].full,
      plannedHours: Number((plannedMins / 60).toFixed(2)),
      actualHours: Number((actualSecs / 3600).toFixed(2)),
      plannedMinutes: plannedMins,
      actualMinutes: Math.round(actualSecs / 60),
    };
  });
}

export function computeSubjectDistribution(
  subjects: Subject[],
  focusRecords: FocusSessionRecord[],
  allowedDates: Set<string> | null,
  scope: AnalyticsScope
) {
  const secondsBySubject = new Map<string, number>();
  for (const r of focusRecords) {
    if (allowedDates && !allowedDates.has(r.date)) continue;
    if (!matchesScope(r.category, scope)) continue;
    const key = r.subjectId ?? 'unassigned';
    secondsBySubject.set(key, (secondsBySubject.get(key) ?? 0) + r.focusedSeconds);
  }

  return subjects
    .map((s) => {
      const secs = secondsBySubject.get(s.id) ?? 0;
      return {
        subjectId: s.id,
        name: s.name,
        shortName: s.name.length > 14 ? s.name.slice(0, 12) + '…' : s.name,
        minutes: Math.round(secs / 60),
        hours: Number((secs / 3600).toFixed(2)),
        color: s.accentHex,
      };
    })
    .filter((d) => d.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
}

export function computeChapterCompletionData(subjects: Subject[], chapters: Chapter[]) {
  return subjects.map((s) => {
    const chs = chapters.filter((c) => c.subjectId === s.id);
    const completed = chs.filter((c) => c.status === 'completed').length;
    const inProgress = chs.filter((c) => c.status === 'in_progress').length;
    const notStarted = chs.filter((c) => c.status === 'not_started').length;
    return {
      subjectId: s.id,
      name: s.name.length > 12 ? s.name.slice(0, 10) + '…' : s.name,
      fullName: s.name,
      completed,
      inProgress,
      notStarted,
      total: chs.length,
    };
  });
}

export function computeDailyTrendData(
  daysCount: number,
  endDateKey: string,
  focusRecords: FocusSessionRecord[],
  scope: AnalyticsScope
) {
  const result = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const dKey = addDaysToDateKey(endDateKey, -i);
    const secs = focusRecords
      .filter((r) => r.date === dKey && matchesScope(r.category, scope))
      .reduce((sum, r) => sum + r.focusedSeconds, 0);
    result.push({
      dateKey: dKey,
      label: formatShortDate(dKey),
      hours: Number((secs / 3600).toFixed(2)),
      minutes: Math.round(secs / 60),
    });
  }
  return result;
}

export function computeMonthlyComparisonData(
  focusRecords: FocusSessionRecord[],
  scope: AnalyticsScope,
  monthsBack = 4
) {
  const now = new Date();
  const result = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const prefix = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    const secs = focusRecords
      .filter((r) => r.date.startsWith(prefix) && matchesScope(r.category, scope))
      .reduce((sum, r) => sum + r.focusedSeconds, 0);
    result.push({
      monthKey: prefix,
      label,
      hours: Number((secs / 3600).toFixed(2)),
      minutes: Math.round(secs / 60),
    });
  }
  return result;
}

export function getMonthDatePrefix(date: Date = new Date()): string {
  const key = toLocalDateKey(date);
  return key.slice(0, 7); // YYYY-MM
}
