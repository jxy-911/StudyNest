import Dexie, { type Table } from 'dexie';
import type {
  Chapter,
  FocusSessionRecord,
  PlannedSession,
  RoutineActivity,
  RoutineTemplate,
  Subject,
  UserSettings,
  WeeklyTemplate,
} from '../types/models';
import {
  createDefaultRoutineActivities,
  createDefaultRoutineTemplates,
  createDefaultSubjects,
  DEFAULT_SETTINGS,
} from './seedData';
import {
  createDefaultChapters,
  filterMissingDefaultChapters,
  SYLLABUS_SEED_VERSION,
} from './defaultChapters';

export class StudyNestDB extends Dexie {
  routineTemplates!: Table<RoutineTemplate, string>;
  routineActivities!: Table<RoutineActivity, string>;
  subjects!: Table<Subject, string>;
  chapters!: Table<Chapter, string>;
  plannedSessions!: Table<PlannedSession, string>;
  weeklyTemplates!: Table<WeeklyTemplate, string>;
  focusRecords!: Table<FocusSessionRecord, string>;
  settings!: Table<UserSettings, string>;

  constructor() {
    super('StudyNestDatabase');
    this.version(1).stores({
      routineTemplates: 'id, isDefault, isActive',
      routineActivities: 'id, templateId, category, startMinutes',
      subjects: 'id, displayOrder, name',
      chapters: 'id, subjectId, status, priority, deadline, displayOrder',
      plannedSessions: 'id, date, subjectId, status, category',
      weeklyTemplates: 'id, name',
      focusRecords: 'id, date, subjectId, chapterId, plannedSessionId, category',
      settings: 'id',
    });
  }
}

export const db = new StudyNestDB();

const SYLLABUS_FLAG_KEY = `studynest_syllabus_seeded_${SYLLABUS_SEED_VERSION}`;

let initPromise: Promise<void> | null = null;

/**
 * Idempotently seeds the database on first launch with:
 *   - Default settings (Saturday week start, 12-hour AM/PM clock)
 *   - Permanent 24-hour routine templates & activities (Teacher Days & Regular Days)
 *   - Exact 12 subjects and the user-provided Bengali syllabus chapter database
 *     (English 1st & 2nd Paper remain empty until chapters are added)
 */
export async function ensureDatabaseSeeded(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await db.open();

      const settingsCount = await db.settings.count();
      if (settingsCount === 0) {
        await db.settings.put(DEFAULT_SETTINGS);
      }

      const templateCount = await db.routineTemplates.count();
      if (templateCount === 0) {
        await db.routineTemplates.bulkPut(createDefaultRoutineTemplates());
      }

      const activityCount = await db.routineActivities.count();
      if (activityCount === 0) {
        await db.routineActivities.bulkPut(createDefaultRoutineActivities());
      }

      const subjectCount = await db.subjects.count();
      if (subjectCount === 0) {
        await db.subjects.bulkPut(createDefaultSubjects());
      } else {
        // Keep existing users' Religion Bengali label aligned with the curriculum
        const rel = await db.subjects.get('religion');
        if (rel && rel.bengaliName === 'ধর্ম ও নৈতিক শিক্ষা') {
          await db.subjects.update('religion', { bengaliName: 'ইসলাম ও নৈতিক শিক্ষা' });
        }
      }

      const alreadySeeded =
        typeof localStorage !== 'undefined' &&
        localStorage.getItem(SYLLABUS_FLAG_KEY) === '1';

      if (!alreadySeeded) {
        const existingChapters = await db.chapters.toArray();
        const missing = filterMissingDefaultChapters(existingChapters, createDefaultChapters());
        if (missing.length > 0) {
          await db.chapters.bulkPut(missing);
        }
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(SYLLABUS_FLAG_KEY, '1');
        }
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export function resetInitPromiseForTests(): void {
  initPromise = null;
}
