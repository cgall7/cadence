import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adventStart, journeyChapters, journeyYear, trailStops } from '../lib/journey.ts';
import { liturgicalSeasonForDate } from '../lib/liturgical-season.ts';

test('the seven destinations and two landmarks cover the 2027 U.S. calendar', () => {
  const chapters = journeyChapters(2027);
  assert.deepEqual(chapters.map(entry => [entry.part, entry.number, entry.days[0], entry.days.at(-1)]), [
    ['advent', 1, '2026-11-29', '2026-12-24'], ['christmas', 2, '2026-12-25', '2027-01-10'],
    ['winter', null, '2027-01-11', '2027-02-09'], ['lent', 3, '2027-02-10', '2027-03-24'],
    ['triduum', null, '2027-03-25', '2027-03-27'], ['easter', 4, '2027-03-28', '2027-05-16'],
    ['summer', 5, '2027-05-17', '2027-08-14'], ['michael', 6, '2027-08-15', '2027-09-28'],
    ['autumn', 7, '2027-09-29', '2027-11-27'],
  ]);
  assert.equal(liturgicalSeasonForDate('2027-09-28'), 'ordinary');
  assert.equal(liturgicalSeasonForDate('2027-03-26'), 'triduum');
});

test('every civil date belongs to exactly one reachable part, including leap days and clipped years', () => {
  for (const year of [1, 2024, 2025, 2027, 2038, 9999, 10000]) {
    const chapters = journeyChapters(year);
    const days = chapters.flatMap(part => part.days);
    assert.equal(days[0], year === 1 ? '0001-01-01' : adventStart(year - 1));
    assert.equal(new Set(days).size, days.length);
    for (const [i, date] of days.entries()) {
      assert.equal(journeyYear(date), year);
      if (i > 0) assert.equal(Date.parse(date) - Date.parse(days[i - 1]), 86_400_000);
    }
    const after = year === 10000 ? '+010000-01-01' : adventStart(year);
    assert.equal(Date.parse(after) - Date.parse(days.at(-1)!), 86_400_000);
    for (const chapter of chapters) assert.ok(trailStops[chapter.position]);
    const michael = chapters.find(chapter => chapter.part === 'michael');
    if (year !== 10000) assert.equal(michael?.days.length, 45);
  }
  assert.equal(journeyChapters(1)[0].position, 1);
});
