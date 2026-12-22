import type {
  Chapter,
  PlannedSession,
  RoutineActivity,
  WeekdayIndex,
} from '../types/models';
import { TEACHER_DAYS } from './constants';
import {
  addDaysToDateKey,
  formatShortDate,
  parseLocalDateKey,
  rangesOverlap,
} from './timeUtils';

export function getWeekdayIndex(dateKey: string): WeekdayIndex {
  return parseLocalDateKey(dateKey).getDay() as WeekdayIndex;
}

/**
 * Returns the 7 YYYY-MM-DD keys for the week containing `referenceDateKey`,
 * starting on `weekStartsOn` (default 6 = Saturday).
 */
export function getWeekDates(referenceDateKey: string, weekStartsOn: WeekdayIndex = 6): string[] {
  const refDay = getWeekdayIndex(referenceDateKey);
  const diff = (refDay - weekStartsOn + 7) % 7;
  const startKey = addDaysToDateKey(referenceDateKey, -diff);
  return Array.from({ length: 7 }, (_, i) => addDaysToDateKey(startKey, i));
}

export function formatWeekRange(weekDates: string[]): string {
  if (weekDates.length === 0) return '';
  const first = weekDates[0];
  const last = weekDates[weekDates.length - 1];
  const firstDate = parseLocalDateKey(first);
  const lastDate = parseLocalDateKey(last);
  const yearLabel =
    firstDate.getFullYear() === lastDate.getFullYear()
      ? `, ${lastDate.getFullYear()}`
      : '';
  return `${formatShortDate(first)} – ${formatShortDate(last)}${yearLabel}`;
}

export function isTeacherDay(dayOfWeek: WeekdayIndex): boolean {
  return TEACHER_DAYS.includes(dayOfWeek);
}

/**
 * Filters and sorts routine activities for a specific weekday and template.
 */
export function getRoutineForDay(
  allActivities: RoutineActivity[],
  templateId: string,
  dayOfWeek: WeekdayIndex
): RoutineActivity[] {
  return allActivities
    .filter((a) => a.templateId === templateId && a.daysOfWeek.includes(dayOfWeek))
    .sort((a, b) => a.startMinutes - b.startMinutes || a.displayOrder - b.displayOrder);
}

/**
 * Returns academic study windows (independent study and model test) for a given day.
 */
export function getStudyWindowsForDay(
  allActivities: RoutineActivity[],
  templateId: string,
  dayOfWeek: WeekdayIndex
): RoutineActivity[] {
  return getRoutineForDay(allActivities, templateId, dayOfWeek).filter(
    (a) => a.isStudyWindow || a.category === 'independent_study' || a.category === 'model_test'
  );
}

export interface DayAllocationSummary {
  isTeacherDay: boolean;
  independentStudyMinutes: number;
  modelTestMinutes: number;
  teacherSessionMinutes: number;
  onlineClassMinutes: number;
  sleepRestMinutes: number;
  breaksAndMealsMinutes: number;
  freeMinutes: number;
  independentPlusModelMinutes: number;
  totalAcademicMinutes: number;
}

/**
 * Accurately calculates scheduled academic and rest allocations for a weekday
 * without conflating independent study, model test, teacher session, and online class.
 */
export function calculateDayAllocation(
  allActivities: RoutineActivity[],
  templateId: string,
  dayOfWeek: WeekdayIndex
): DayAllocationSummary {
  const activities = getRoutineForDay(allActivities, templateId, dayOfWeek);
  let independentStudyMinutes = 0;
  let modelTestMinutes = 0;
  let teacherSessionMinutes = 0;
  let onlineClassMinutes = 0;
  let sleepRestMinutes = 0;
  let breaksAndMealsMinutes = 0;
  let freeMinutes = 0;

  for (const act of activities) {
    const dur = Math.max(0, act.endMinutes - act.startMinutes);
    switch (act.category) {
      case 'independent_study':
        independentStudyMinutes += dur;
        break;
      case 'model_test':
        modelTestMinutes += dur;
        break;
      case 'teacher_session':
        teacherSessionMinutes += dur;
        break;
      case 'online_class':
        onlineClassMinutes += dur;
        break;
      case 'sleep':
        sleepRestMinutes += dur;
        break;
      case 'meal':
      case 'break':
        breaksAndMealsMinutes += dur;
        break;
      case 'free':
        freeMinutes += dur;
        break;
    }
  }

  return {
    isTeacherDay: teacherSessionMinutes > 0 || onlineClassMinutes > 0 || isTeacherDay(dayOfWeek),
    independentStudyMinutes,
    modelTestMinutes,
    teacherSessionMinutes,
    onlineClassMinutes,
    sleepRestMinutes,
    breaksAndMealsMinutes,
    freeMinutes,
    independentPlusModelMinutes: independentStudyMinutes + modelTestMinutes,
    totalAcademicMinutes:
      independentStudyMinutes + modelTestMinutes + teacherSessionMinutes + onlineClassMinutes,
  };
}

/**
 * Identifies the current active routine activity and next upcoming activity
 * based on local minutes since midnight.
 */
export function getCurrentAndNextActivity(
  dayRoutine: RoutineActivity[],
  nowMinutes: number
): {
  current: RoutineActivity | null;
  next: RoutineActivity | null;
  minutesRemaining: number;
  progressPercent: number;
} {
  if (dayRoutine.length === 0) {
    return { current: null, next: null, minutesRemaining: 0, progressPercent: 0 };
  }

  const currentIdx = dayRoutine.findIndex(
    (act) => nowMinutes >= act.startMinutes && nowMinutes < act.endMinutes
  );

  if (currentIdx === -1) {
    const upcoming = dayRoutine.find((act) => act.startMinutes > nowMinutes) ?? dayRoutine[0];
    return { current: null, next: upcoming, minutesRemaining: 0, progressPercent: 0 };
  }

  const current = dayRoutine[currentIdx];
  const next = dayRoutine[currentIdx + 1] ?? dayRoutine[0] ?? null;
  const total = Math.max(1, current.endMinutes - current.startMinutes);
  const elapsed = Math.max(0, nowMinutes - current.startMinutes);
  const minutesRemaining = Math.max(0, current.endMinutes - nowMinutes);
  const progressPercent = Math.min(100, Math.round((elapsed / total) * 100));

  return { current, next, minutesRemaining, progressPercent };
}

export interface ScheduleConflict {
  type: 'routine_blocked' | 'session_overlap' | 'invalid_range';
  message: string;
  conflictingActivity?: RoutineActivity;
  conflictingSession?: PlannedSession;
}

const BLOCKED_CATEGORIES = new Set(['sleep', 'meal', 'break', 'teacher_session', 'online_class']);

/**
 * Validates a proposed planned session against the permanent routine and existing sessions.
 */
export function detectSessionConflicts(
  candidate: {
    id?: string;
    date: string;
    startMinutes: number;
    endMinutes: number;
    category: PlannedSession['category'];
  },
  dayRoutine: RoutineActivity[],
  existingSessions: PlannedSession[]
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];

  if (candidate.endMinutes <= candidate.startMinutes) {
    conflicts.push({
      type: 'invalid_range',
      message: 'End time must be after start time.',
    });
    return conflicts;
  }

  // Ordinary study sessions must not overlap sleep, meals, breaks, teacher sessions, or online classes
  if (candidate.category === 'independent_study') {
    for (const act of dayRoutine) {
      if (
        BLOCKED_CATEGORIES.has(act.category) &&
        rangesOverlap(candidate.startMinutes, candidate.endMinutes, act.startMinutes, act.endMinutes)
      ) {
        conflicts.push({
          type: 'routine_blocked',
          message: `Overlaps "${act.title}" in your daily routine.`,
          conflictingActivity: act,
        });
      }
    }
  }

  // Check overlaps against other planned sessions on the same date
  for (const s of existingSessions) {
    if (s.date !== candidate.date) continue;
    if (candidate.id && s.id === candidate.id) continue;
    if (rangesOverlap(candidate.startMinutes, candidate.endMinutes, s.startMinutes, s.endMinutes)) {
      conflicts.push({
        type: 'session_overlap',
        message: 'Overlaps another planned study session on this day.',
        conflictingSession: s,
      });
    }
  }

  return conflicts;
}

/**
 * Checks if a routine activity overlaps with any other routine activity on shared weekdays.
 */
export function detectRoutineActivityConflicts(
  candidate: Omit<RoutineActivity, 'id'> & { id?: string },
  existing: RoutineActivity[]
): RoutineActivity[] {
  return existing.filter((other) => {
    if (other.templateId !== candidate.templateId) return false;
    if (candidate.id && other.id === candidate.id) return false;
    const sharesDay = candidate.daysOfWeek.some((d) => other.daysOfWeek.includes(d));
    if (!sharesDay) return false;
    return rangesOverlap(
      candidate.startMinutes,
      candidate.endMinutes,
      other.startMinutes,
      other.endMinutes
    );
  });
}

/**
 * Returns chapters not currently allocated to an upcoming (planned, date >= todayKey) study session,
 * sorted by:
 *   1. High priority
 *   2. Overdue chapters
 *   3. Approaching deadlines
 *   4. Incomplete chapters not recently scheduled
 */
export function getUnscheduledChapters(
  chapters: Chapter[],
  sessions: PlannedSession[],
  todayKey: string
): Chapter[] {
  const scheduledUpcomingIds = new Set<string>();
  const lastScheduledByChapter = new Map<string, string>();

  for (const s of sessions) {
    for (const cid of s.chapterIds) {
      if (s.status === 'planned' && s.date >= todayKey) {
        scheduledUpcomingIds.add(cid);
      }
      const prev = lastScheduledByChapter.get(cid);
      if (!prev || s.date > prev) {
        lastScheduledByChapter.set(cid, s.date);
      }
    }
  }

  const priorityRank = { high: 0, medium: 1, low: 2 };

  return chapters
    .filter((ch) => ch.status !== 'completed' && !scheduledUpcomingIds.has(ch.id))
    .sort((a, b) => {
      // 1. High-priority first
      const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
      if (pDiff !== 0) return pDiff;

      // 2. Overdue before non-overdue
      const aOverdue = a.deadline !== '' && a.deadline < todayKey;
      const bOverdue = b.deadline !== '' && b.deadline < todayKey;
      if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;

      // 3. Approaching deadlines
      const aHasDl = a.deadline !== '';
      const bHasDl = b.deadline !== '';
      if (aHasDl && bHasDl) {
        const dDiff = a.deadline.localeCompare(b.deadline);
        if (dDiff !== 0) return dDiff;
      } else if (aHasDl !== bHasDl) {
        return aHasDl ? -1 : 1;
      }

      // 4. Not recently scheduled first
      const aLast = lastScheduledByChapter.get(a.id) ?? '';
      const bLast = lastScheduledByChapter.get(b.id) ?? '';
      if (aLast !== bLast) return aLast.localeCompare(bLast);

      return a.displayOrder - b.displayOrder;
    });
}
