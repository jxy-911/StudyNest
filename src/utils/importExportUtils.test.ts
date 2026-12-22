import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseChaptersFromFileText,
  parseCsv,
  validateBackupPayload,
} from './importExportUtils';
import { createDefaultSubjects } from '../database/seedData';

const subjects = createDefaultSubjects();

test('parseCsv handles quoted fields and escaped quotes', () => {
  const rows = parseCsv('subject,title,notes\nPhysics,"Motion, Force","Read ""page 12"""');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[1], ['Physics', 'Motion, Force', 'Read "page 12"']);
});

test('parseChaptersFromFileText detects duplicates and unknown subjects', () => {
  const json = JSON.stringify([
    { subject: 'Physics', chapterNumber: '1', title: 'Vectors', priority: 'high', estimatedMinutes: 90 },
    { subject: 'Physics', chapterNumber: '1', title: 'vectors', priority: 'medium', estimatedMinutes: 60 },
    { subject: 'NonExistentSubject', chapterNumber: '2', title: 'Mystery', priority: 'low' },
  ]);
  const res = parseChaptersFromFileText(json, 'chapters.json', subjects, []);
  assert.equal(res.rows.length, 3);
  assert.equal(res.rows[0].matchedSubjectId, 'physics');
  assert.equal(res.rows[0].isDuplicate, false);
  assert.equal(res.rows[1].isDuplicate, true);
  assert.ok(res.rows[2].errors.length > 0);
});

test('validateBackupPayload rejects malformed JSON and accepts valid backup shape', () => {
  assert.equal(validateBackupPayload({ hello: 'world' }).valid, false);
  const valid = validateBackupPayload({
    app: 'StudyNest',
    schemaVersion: 1,
    exportedAt: '2026-12-22T00:00:00.000Z',
    data: {
      routineTemplates: [],
      routineActivities: [],
      subjects: [],
      chapters: [],
      plannedSessions: [],
      weeklyTemplates: [],
      focusRecords: [],
      settings: [],
    },
  });
  assert.equal(valid.valid, true);
});
