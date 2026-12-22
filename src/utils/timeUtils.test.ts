import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDurationMinutes,
  formatMinutesToTime,
  formatTimeRange,
  minutesToParts,
  partsToMinutes,
  rangesOverlap,
} from './timeUtils';

test('formatMinutesToTime handles midnight, noon, and 11:59 PM boundaries accurately', () => {
  assert.equal(formatMinutesToTime(0), '12:00 AM');
  assert.equal(formatMinutesToTime(360), '6:00 AM');
  assert.equal(formatMinutesToTime(570), '9:30 AM');
  assert.equal(formatMinutesToTime(720), '12:00 PM');
  assert.equal(formatMinutesToTime(750), '12:30 PM');
  assert.equal(formatMinutesToTime(870), '2:30 PM');
  assert.equal(formatMinutesToTime(1170), '7:30 PM');
  assert.equal(formatMinutesToTime(1439), '11:59 PM');
  assert.equal(formatMinutesToTime(1440), '12:00 AM');
});

test('partsToMinutes and minutesToParts round-trip 12-hour boundaries', () => {
  assert.equal(partsToMinutes(12, 0, 'AM'), 0);
  assert.equal(partsToMinutes(12, 0, 'PM'), 720);
  assert.equal(partsToMinutes(11, 59, 'PM'), 1439);
  assert.deepEqual(minutesToParts(0), { hour12: 12, minute: 0, period: 'AM' });
  assert.deepEqual(minutesToParts(720), { hour12: 12, minute: 0, period: 'PM' });
  assert.deepEqual(minutesToParts(1170), { hour12: 7, minute: 30, period: 'PM' });
});

test('formatTimeRange and formatDurationMinutes format cleanly', () => {
  assert.equal(formatTimeRange(1140, 1170), '7:00 PM – 7:30 PM');
  assert.equal(formatTimeRange(1380, 1440), '11:00 PM – 12:00 AM');
  assert.equal(formatDurationMinutes(150), '2h 30m');
  assert.equal(formatDurationMinutes(180), '3h');
  assert.equal(formatDurationMinutes(30), '30m');
});

test('rangesOverlap detects strict interior overlap and allows adjacent blocks', () => {
  assert.equal(rangesOverlap(360, 540, 540, 570), false); // adjacent
  assert.equal(rangesOverlap(360, 540, 500, 600), true);  // overlapping
  assert.equal(rangesOverlap(1170, 1230, 1230, 1260), false);
});
