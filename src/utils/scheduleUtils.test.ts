import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDayAllocation,
  detectSessionConflicts,
  getCurrentAndNextActivity,
  getRoutineForDay,
  getUnscheduledChapters,
  getWeekDates,
} from './scheduleUtils';
import { createDefaultRoutineActivities } from '../database/seedData';
import type { Chapter, PlannedSession } from '../types/models';

const defaultActivities = createDefaultRoutineActivities();

test('permanent routine covers exact 24 hours on both Teacher and Regular days', () => {
  for (let d = 0; d < 7; d++) {
    const dayRoutine = getRoutineForDay(defaultActivities, 'regular_school_day', d as 0);
    const totalMinutes = dayRoutine.reduce((sum, a) => sum + (a.endMinutes - a.startMinutes), 0);
    assert.equal(totalMinutes, 1440, `Expected 1440 minutes for weekday ${d}`);
  }
});

test('regular study days (Sun/Wed/Thu/Fri) have 11h academic and 8.5h sleep/rest', () => {
  for (const d of [0, 3, 4, 5] as const) {
    const alloc = calculateDayAllocation(defaultActivities, 'regular_school_day', d);
    assert.equal(alloc.isTeacherDay, false);
    assert.equal(alloc.independentStudyMinutes, 600); // 3 + 3 + 4 = 10h
    assert.equal(alloc.modelTestMinutes, 60);         // 1h
    assert.equal(alloc.teacherSessionMinutes, 0);
    assert.equal(alloc.onlineClassMinutes, 0);
    assert.equal(alloc.totalAcademicMinutes, 660);    // 11h
    assert.equal(alloc.sleepRestMinutes, 510);        // 8.5h
  }
});

test('teacher days (Sat/Mon/Tue) have 10h total academic: 7h indep+model, 1h teacher, 2h online', () => {
  for (const d of [6, 1, 2] as const) {
    const alloc = calculateDayAllocation(defaultActivities, 'regular_school_day', d);
    assert.equal(alloc.isTeacherDay, true);
    assert.equal(alloc.independentStudyMinutes, 360); // 3 + 3 = 6h
    assert.equal(alloc.modelTestMinutes, 60);         // 1h
    assert.equal(alloc.independentPlusModelMinutes, 420); // 7h
    assert.equal(alloc.teacherSessionMinutes, 60);    // 1h
    assert.equal(alloc.onlineClassMinutes, 120);      // 2h
    assert.equal(alloc.totalAcademicMinutes, 600);    // 10h
    assert.equal(alloc.sleepRestMinutes, 510);        // 8.5h
  }
});

test('getWeekDates defaults to Saturday start', () => {
  // 2026-12-22 is Tuesday
  const week = getWeekDates('2026-12-22', 6);
  assert.equal(week.length, 7);
  assert.equal(week[0], '2026-12-19'); // Saturday
  assert.equal(week[6], '2026-12-25'); // Friday
});

test('detectSessionConflicts blocks independent study over teacher session and overlaps', () => {
  const saturdayRoutine = getRoutineForDay(defaultActivities, 'regular_school_day', 6);
  const teacherConflict = detectSessionConflicts(
    { date: '2026-12-19', startMinutes: 1170, endMinutes: 1230, category: 'independent_study' },
    saturdayRoutine,
    []
  );
  assert.equal(teacherConflict.length, 1);
  assert.equal(teacherConflict[0].type, 'routine_blocked');

  const valid = detectSessionConflicts(
    { date: '2026-12-19', startMinutes: 360, endMinutes: 480, category: 'independent_study' },
    saturdayRoutine,
    []
  );
  assert.equal(valid.length, 0);
});

test('getCurrentAndNextActivity finds live activity correctly', () => {
  const sat = getRoutineForDay(defaultActivities, 'regular_school_day', 6);
  const res = getCurrentAndNextActivity(sat, 1185); // 7:45 PM
  assert.equal(res.current?.title, 'Teacher Session');
  assert.equal(res.next?.title, 'Free / Transition');
  assert.equal(res.minutesRemaining, 45);
});

test('getUnscheduledChapters prioritizes high priority, overdue, then approaching deadlines', () => {
  const chapters: Chapter[] = [
    {
      id: 'c1', subjectId: 'physics', chapterNumber: '1', title: 'Low Soon', bengaliTitle: '',
      chapterType: 'Theory', priority: 'low', status: 'not_started', estimatedMinutes: 60, actualMinutes: 0,
      deadline: '2026-12-23', notes: '', sourcePage: '', displayOrder: 1, createdAt: '', updatedAt: '',
    },
    {
      id: 'c2', subjectId: 'physics', chapterNumber: '2', title: 'High Future', bengaliTitle: '',
      chapterType: 'Theory', priority: 'high', status: 'not_started', estimatedMinutes: 60, actualMinutes: 0,
      deadline: '2026-12-30', notes: '', sourcePage: '', displayOrder: 2, createdAt: '', updatedAt: '',
    },
    {
      id: 'c3', subjectId: 'physics', chapterNumber: '3', title: 'High Overdue', bengaliTitle: '',
      chapterType: 'Theory', priority: 'high', status: 'in_progress', estimatedMinutes: 60, actualMinutes: 0,
      deadline: '2026-12-10', notes: '', sourcePage: '', displayOrder: 3, createdAt: '', updatedAt: '',
    },
    {
      id: 'c4', subjectId: 'physics', chapterNumber: '4', title: 'Already Scheduled', bengaliTitle: '',
      chapterType: 'Theory', priority: 'high', status: 'not_started', estimatedMinutes: 60, actualMinutes: 0,
      deadline: '2026-12-01', notes: '', sourcePage: '', displayOrder: 4, createdAt: '', updatedAt: '',
    },
  ];
  const sessions: PlannedSession[] = [
    {
      id: 's1', date: '2026-12-25', startMinutes: 360, endMinutes: 420, expectedMinutes: 60,
      subjectId: 'physics', chapterIds: ['c4'], category: 'independent_study', priority: 'high',
      status: 'planned', notes: '', createdAt: '', updatedAt: '',
    },
  ];
  const res = getUnscheduledChapters(chapters, sessions, '2026-12-22');
  assert.deepEqual(res.map((c) => c.id), ['c3', 'c2', 'c1']);
});
