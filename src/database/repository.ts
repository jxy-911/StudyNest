import { db } from './db';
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
import type {
  Chapter,
  FocusSessionRecord,
  PlannedSession,
  RoutineActivity,
  RoutineTemplate,
  StudyNestBackup,
  Subject,
  UserSettings,
  WeekdayIndex,
  WeeklyTemplate,
} from '../types/models';
import { getWeekdayIndex } from '../utils/scheduleUtils';

export function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// === Settings ===
export async function updateSettings(patch: Partial<UserSettings>): Promise<void> {
  const current = (await db.settings.get('default')) ?? DEFAULT_SETTINGS;
  await db.settings.put({ ...current, ...patch, id: 'default' });
}

// === Routine ===
export async function saveRoutineActivity(activity: RoutineActivity): Promise<void> {
  await db.routineActivities.put(activity);
}

export async function deleteRoutineActivity(id: string): Promise<void> {
  await db.routineActivities.delete(id);
}

export async function setActiveRoutineTemplate(templateId: string): Promise<void> {
  const all = await db.routineTemplates.toArray();
  await db.transaction('rw', db.routineTemplates, db.settings, async () => {
    for (const t of all) {
      await db.routineTemplates.update(t.id, { isActive: t.id === templateId });
    }
    await updateSettings({ activeRoutineTemplateId: templateId });
  });
}

export async function createRoutineTemplate(
  name: string,
  description: string,
  cloneFromTemplateId?: string
): Promise<RoutineTemplate> {
  const id = makeId('rtpl');
  const template: RoutineTemplate = {
    id,
    name: name.trim(),
    description: description.trim(),
    isDefault: false,
    isActive: false,
    createdAt: new Date().toISOString(),
  };
  await db.transaction('rw', db.routineTemplates, db.routineActivities, async () => {
    await db.routineTemplates.put(template);
    if (cloneFromTemplateId) {
      const source = await db.routineActivities
        .where('templateId')
        .equals(cloneFromTemplateId)
        .toArray();
      const clones = source.map((a) => ({
        ...a,
        id: makeId('ract'),
        templateId: id,
      }));
      if (clones.length > 0) await db.routineActivities.bulkPut(clones);
    }
  });
  return template;
}

export async function resetDefaultRoutine(): Promise<void> {
  const defaults = createDefaultRoutineActivities().filter(
    (a) => a.templateId === 'regular_school_day'
  );
  await db.transaction('rw', db.routineActivities, async () => {
    const existing = await db.routineActivities
      .where('templateId')
      .equals('regular_school_day')
      .toArray();
    await db.routineActivities.bulkDelete(existing.map((e) => e.id));
    await db.routineActivities.bulkPut(defaults);
  });
}

// === Subjects ===
export async function saveSubject(subject: Subject): Promise<void> {
  await db.subjects.put(subject);
}

export async function deleteSubjectCascade(subjectId: string): Promise<void> {
  await db.transaction('rw', db.subjects, db.chapters, db.plannedSessions, async () => {
    await db.subjects.delete(subjectId);
    const chs = await db.chapters.where('subjectId').equals(subjectId).toArray();
    const chIds = chs.map((c) => c.id);
    if (chIds.length > 0) await db.chapters.bulkDelete(chIds);
    const sessions = await db.plannedSessions.where('subjectId').equals(subjectId).toArray();
    if (sessions.length > 0) await db.plannedSessions.bulkDelete(sessions.map((s) => s.id));
  });
}

export async function reorderSubjects(orderedIds: string[]): Promise<void> {
  await db.transaction('rw', db.subjects, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.subjects.update(orderedIds[i], { displayOrder: i + 1 });
    }
  });
}

// === Chapters ===
export async function saveChapter(chapter: Chapter): Promise<void> {
  await db.chapters.put({ ...chapter, updatedAt: new Date().toISOString() });
}

export async function deleteChapter(chapterId: string): Promise<void> {
  await db.transaction('rw', db.chapters, db.plannedSessions, async () => {
    await db.chapters.delete(chapterId);
    const sessions = await db.plannedSessions.toArray();
    for (const s of sessions) {
      if (s.chapterIds.includes(chapterId)) {
        await db.plannedSessions.update(s.id, {
          chapterIds: s.chapterIds.filter((id) => id !== chapterId),
        });
      }
    }
  });
}

export async function bulkImportChapters(chapters: Chapter[]): Promise<void> {
  await db.chapters.bulkPut(chapters);
}

export async function reorderChapters(orderedIds: string[]): Promise<void> {
  await db.transaction('rw', db.chapters, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.chapters.update(orderedIds[i], { displayOrder: i + 1 });
    }
  });
}

export async function restoreMissingDefaultChapters(): Promise<number> {
  const existing = await db.chapters.toArray();
  const missing = filterMissingDefaultChapters(existing, createDefaultChapters());
  if (missing.length > 0) {
    await db.chapters.bulkPut(missing);
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(`studynest_syllabus_seeded_${SYLLABUS_SEED_VERSION}`, '1');
  }
  return missing.length;
}

// === Planned Sessions ===
export async function savePlannedSession(session: PlannedSession): Promise<void> {
  await db.plannedSessions.put({ ...session, updatedAt: new Date().toISOString() });
}

export async function deletePlannedSession(id: string): Promise<void> {
  await db.plannedSessions.delete(id);
}

export async function clearWeekSessions(weekDates: string[]): Promise<number> {
  const set = new Set(weekDates);
  const all = await db.plannedSessions.toArray();
  const toDelete = all.filter((s) => set.has(s.date)).map((s) => s.id);
  if (toDelete.length > 0) await db.plannedSessions.bulkDelete(toDelete);
  return toDelete.length;
}

/**
 * Duplicates sessions from sourceWeekDates into targetWeekDates.
 * NEVER marks copied sessions as completed.
 */
export async function duplicateWeekSessions(
  sourceWeekDates: string[],
  targetWeekDates: string[]
): Promise<number> {
  const all = await db.plannedSessions.toArray();
  const now = new Date().toISOString();
  const newSessions: PlannedSession[] = [];

  for (let i = 0; i < Math.min(sourceWeekDates.length, targetWeekDates.length); i++) {
    const srcDate = sourceWeekDates[i];
    const tgtDate = targetWeekDates[i];
    const matches = all.filter((s) => s.date === srcDate);
    for (const s of matches) {
      newSessions.push({
        ...s,
        id: makeId('sess'),
        date: tgtDate,
        status: 'planned', // Explicitly never completed when copied
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  if (newSessions.length > 0) await db.plannedSessions.bulkPut(newSessions);
  return newSessions.length;
}

// === Weekly Templates ===
export async function saveWeeklyTemplateFromWeek(
  name: string,
  description: string,
  weekDates: string[]
): Promise<WeeklyTemplate> {
  const set = new Set(weekDates);
  const all = await db.plannedSessions.toArray();
  const items = all
    .filter((s) => set.has(s.date))
    .map((s) => ({
      dayOfWeek: getWeekdayIndex(s.date),
      startMinutes: s.startMinutes,
      endMinutes: s.endMinutes,
      expectedMinutes: s.expectedMinutes,
      subjectId: s.subjectId,
      chapterIds: [...s.chapterIds],
      category: s.category,
      priority: s.priority,
      notes: s.notes,
    }));

  const now = new Date().toISOString();
  const template: WeeklyTemplate = {
    id: makeId('wtpl'),
    name: name.trim(),
    description: description.trim(),
    items,
    createdAt: now,
    updatedAt: now,
  };
  await db.weeklyTemplates.put(template);
  return template;
}

export async function updateWeeklyTemplate(template: WeeklyTemplate): Promise<void> {
  await db.weeklyTemplates.put({ ...template, updatedAt: new Date().toISOString() });
}

export async function deleteWeeklyTemplate(id: string): Promise<void> {
  await db.weeklyTemplates.delete(id);
}

export async function applyWeeklyTemplateToWeek(
  template: WeeklyTemplate,
  targetWeekDates: string[]
): Promise<number> {
  const dateByWeekday = new Map<WeekdayIndex, string>();
  for (const d of targetWeekDates) {
    dateByWeekday.set(getWeekdayIndex(d), d);
  }
  const now = new Date().toISOString();
  const newSessions: PlannedSession[] = [];
  for (const item of template.items) {
    const tgtDate = dateByWeekday.get(item.dayOfWeek);
    if (!tgtDate) continue;
    newSessions.push({
      id: makeId('sess'),
      date: tgtDate,
      startMinutes: item.startMinutes,
      endMinutes: item.endMinutes,
      expectedMinutes: item.expectedMinutes,
      subjectId: item.subjectId,
      chapterIds: [...item.chapterIds],
      category: item.category,
      priority: item.priority,
      status: 'planned', // Never auto-mark copied sessions as completed
      notes: item.notes,
      createdAt: now,
      updatedAt: now,
    });
  }
  if (newSessions.length > 0) await db.plannedSessions.bulkPut(newSessions);
  return newSessions.length;
}

// === Focus Records ===
export async function recordFocusSession(record: FocusSessionRecord): Promise<void> {
  await db.transaction('rw', db.focusRecords, db.chapters, async () => {
    await db.focusRecords.put(record);
    if (record.chapterId && record.focusedSeconds > 0) {
      const ch = await db.chapters.get(record.chapterId);
      if (ch) {
        const addedMinutes = Math.max(0, Math.round(record.focusedSeconds / 60));
        await db.chapters.update(ch.id, {
          actualMinutes: (ch.actualMinutes || 0) + addedMinutes,
          updatedAt: new Date().toISOString(),
        });
      }
    }
  });
}

export async function deleteFocusRecord(id: string): Promise<void> {
  await db.focusRecords.delete(id);
}

// === Backup / Restore / Reset ===
export async function exportFullBackup(): Promise<StudyNestBackup> {
  const [
    routineTemplates,
    routineActivities,
    subjects,
    chapters,
    plannedSessions,
    weeklyTemplates,
    focusRecords,
    settings,
  ] = await Promise.all([
    db.routineTemplates.toArray(),
    db.routineActivities.toArray(),
    db.subjects.toArray(),
    db.chapters.toArray(),
    db.plannedSessions.toArray(),
    db.weeklyTemplates.toArray(),
    db.focusRecords.toArray(),
    db.settings.toArray(),
  ]);

  return {
    app: 'StudyNest',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: {
      routineTemplates,
      routineActivities,
      subjects,
      chapters,
      plannedSessions,
      weeklyTemplates,
      focusRecords,
      settings,
    },
  };
}

export async function restoreFullBackup(
  backup: StudyNestBackup,
  mode: 'replace' | 'merge'
): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.routineTemplates,
      db.routineActivities,
      db.subjects,
      db.chapters,
      db.plannedSessions,
      db.weeklyTemplates,
      db.focusRecords,
      db.settings,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.routineTemplates.clear(),
          db.routineActivities.clear(),
          db.subjects.clear(),
          db.chapters.clear(),
          db.plannedSessions.clear(),
          db.weeklyTemplates.clear(),
          db.focusRecords.clear(),
          db.settings.clear(),
        ]);
      }

      if (backup.data.routineTemplates?.length) {
        await db.routineTemplates.bulkPut(backup.data.routineTemplates);
      }
      if (backup.data.routineActivities?.length) {
        await db.routineActivities.bulkPut(backup.data.routineActivities);
      }
      if (backup.data.subjects?.length) {
        await db.subjects.bulkPut(backup.data.subjects);
      }
      if (backup.data.chapters?.length) {
        await db.chapters.bulkPut(backup.data.chapters);
      }
      if (backup.data.plannedSessions?.length) {
        await db.plannedSessions.bulkPut(backup.data.plannedSessions);
      }
      if (backup.data.weeklyTemplates?.length) {
        await db.weeklyTemplates.bulkPut(backup.data.weeklyTemplates);
      }
      if (backup.data.focusRecords?.length) {
        await db.focusRecords.bulkPut(backup.data.focusRecords);
      }
      if (backup.data.settings?.length) {
        await db.settings.bulkPut(backup.data.settings);
      } else if (mode === 'replace') {
        await db.settings.put(DEFAULT_SETTINGS);
      }
    }
  );
}

export async function resetAllApplicationData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.routineTemplates,
      db.routineActivities,
      db.subjects,
      db.chapters,
      db.plannedSessions,
      db.weeklyTemplates,
      db.focusRecords,
      db.settings,
    ],
    async () => {
      await Promise.all([
        db.routineTemplates.clear(),
        db.routineActivities.clear(),
        db.subjects.clear(),
        db.chapters.clear(),
        db.plannedSessions.clear(),
        db.weeklyTemplates.clear(),
        db.focusRecords.clear(),
        db.settings.clear(),
      ]);
      await db.settings.put(DEFAULT_SETTINGS);
      await db.routineTemplates.bulkPut(createDefaultRoutineTemplates());
      await db.routineActivities.bulkPut(createDefaultRoutineActivities());
      await db.subjects.bulkPut(createDefaultSubjects());
      await db.chapters.bulkPut(createDefaultChapters());
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(`studynest_syllabus_seeded_${SYLLABUS_SEED_VERSION}`, '1');
      }
    }
  );
}
