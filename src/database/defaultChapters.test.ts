import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSubjects } from './seedData.ts';
import {
  createDefaultChapters,
  filterMissingDefaultChapters,
} from './defaultChapters.ts';

test('default chapters map to valid subject IDs with unique IDs and non-empty titles', () => {
  const subjects = createDefaultSubjects();
  const validSubjectIds = new Set(subjects.map((s) => s.id));
  const chapters = createDefaultChapters('2026-12-22T00:00:00.000Z');
  const seenIds = new Set<string>();

  for (const ch of chapters) {
    assert.ok(validSubjectIds.has(ch.subjectId), `Invalid subjectId: ${ch.subjectId}`);
    assert.ok(!seenIds.has(ch.id), `Duplicate chapter id: ${ch.id}`);
    seenIds.add(ch.id);
    assert.ok(ch.title.trim().length > 0, `Empty title for ${ch.id}`);
    assert.ok(ch.estimatedMinutes >= 30, `Unrealistic estimate for ${ch.id}`);
    assert.equal(ch.status, 'not_started');
    assert.equal(ch.actualMinutes, 0);
  }
});

test('exact expected counts per subject match user-provided Bengali curriculum', () => {
  const chapters = createDefaultChapters('2026-12-22T00:00:00.000Z');
  const count = (subjectId: string, chapterType?: string) =>
    chapters.filter(
      (c) => c.subjectId === subjectId && (!chapterType || c.chapterType === chapterType)
    ).length;

  assert.equal(count('bangla-1', 'Prose (গদ্য)'), 15);
  assert.equal(count('bangla-1', 'Poetry (কবিতা)'), 15);
  assert.equal(count('bangla-1', 'Supplementary (সহপাঠ)'), 2);
  assert.equal(count('bangla-1'), 32);

  assert.equal(count('bangla-2', 'Grammar (ব্যাকরণ)'), 43);
  assert.equal(count('bangla-2', 'Writing (নির্মিতি)'), 6);
  assert.equal(count('bangla-2'), 49);

  assert.equal(count('english-1'), 0);
  assert.equal(count('english-2'), 0);

  assert.equal(count('physics'), 13);
  assert.equal(count('chemistry'), 12);
  assert.equal(count('general-math'), 17);
  assert.equal(count('higher-math'), 14);
  assert.equal(count('biology'), 14);
  assert.equal(count('bgs'), 15);
  assert.equal(count('ict'), 6);
  assert.equal(count('religion'), 5);
  assert.equal(chapters.length, 177);

  const combinedPoem = chapters.find((c) => c.id === 'ch-bangla-1-poetry-6');
  assert.ok(combinedPoem);
  assert.equal(combinedPoem.title, 'তোমাকে পাওয়ার জন্যে, হে স্বাধীনতা');
});

test('filterMissingDefaultChapters prevents duplicates by id or subjectId+title', () => {
  const defaults = createDefaultChapters('2026-12-22T00:00:00.000Z');
  const firstRun = filterMissingDefaultChapters([], defaults);
  assert.equal(firstRun.length, 177);

  const secondRun = filterMissingDefaultChapters(defaults, defaults);
  assert.equal(secondRun.length, 0);

  const customWithSameTitle = {
    ...defaults[0],
    id: 'ch_user_custom_1',
    title: '  প্রত্যুপকার  ',
  };
  const afterCustom = filterMissingDefaultChapters([customWithSameTitle], defaults);
  assert.equal(afterCustom.length, 176);
});
