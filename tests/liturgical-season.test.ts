import assert from 'node:assert/strict';
import { test } from 'node:test';
import { michaelDay, seasonForDate } from '../lib/liturgical-season.ts';
import { actions, commitments, training } from '../lib/advent-content.ts';

test('U.S. seasons span movable boundaries and the civil new year', () => {
  const boundaries = {
    '2026-11-28':'ordinary', '2026-11-29':'advent', '2026-12-24':'advent', '2026-12-25':'christmas',
    '2027-01-10':'christmas', '2027-01-11':'ordinary', '2024-01-08':'christmas', '2024-01-09':'ordinary',
    '2026-02-17':'ordinary', '2026-02-18':'lent', '2026-04-04':'lent', '2026-04-05':'easter',
    '2026-05-24':'easter', '2026-05-25':'ordinary'
  };
  for (const [date, season] of Object.entries(boundaries)) assert.equal(seasonForDate(date), season, date);
});

test('a personal devotion can overlap Ordinary Time', () => {
  assert.equal(michaelDay('2026-08-14'), null);
  assert.equal(michaelDay('2026-08-15'), 1);
  assert.equal(michaelDay('2026-09-28'), 45);
  assert.equal(michaelDay('2026-09-29'), null);
  assert.equal(seasonForDate('2026-08-15'), 'ordinary');
});

test('Advent content has a unique action every day, independently trackable commitments, and a seven-day rotation', () => {
  const dates = Array.from({length:26}, (_, i) => new Date(Date.UTC(2026,10,29+i)).toISOString().slice(0,10));
  assert.deepEqual(Object.keys(actions), dates);
  assert.equal(new Set(Object.values(actions)).size, 26);
  assert.equal(new Set(commitments.map(c => c.id)).size, 14);
  assert.deepEqual(training.map(d => d.exercises.length), [0, 0, 3, 3, 0, 3, 3]);
});
