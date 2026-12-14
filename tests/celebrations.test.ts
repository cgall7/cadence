import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import { addGift, celebrations, feastDay, feastFor } from '../lib/celebrations.ts';
import { feastAction } from '../lib/feast-actions.ts';
import { journeyChapters, journeyYear, trailStops } from '../lib/journey.ts';
import { checkRoutine, emptySeasonal, routinesOn } from '../lib/season-routines.ts';

test('every Christmas and Easter day has its own action, including years with a Monday Baptism', () => {
  for (let year = 2024; year <= 2050; year++) {
    for (const chapter of journeyChapters(year)) {
      const feast = feastFor(chapter);
      const actions = chapter.days.map(feastAction);
      if (!feast) {
        assert.ok(actions.every(a => a === undefined));
        continue;
      }
      assert.ok(actions.every(a => a && a.length < 160));
      assert.equal(new Set(actions).size, chapter.days.length);
      if (feast === 'easter') {
        assert.equal(actions.length, 50);
        assert.match(actions[7]!, /Divine Mercy/);
        assert.match(actions[49]!, /Holy Spirit/);
      } else {
        assert.match(actions.at(-1)!, /baptism/);
        assert.equal(actions.filter(a => a?.includes('Epiphany')).length, 1);
      }
    }
  }
});

test('the stories use local paintings and the observances use actual U.S. dates', () => {
  for (const story of Object.values(celebrations)) {
    assert.equal(story.scenes.length, 3);
    for (const scene of story.scenes) {
      assert.ok(existsSync(new URL('../public/images/' + scene.art + '.webp', import.meta.url)));
      assert.ok(scene.alt && scene.reference);
    }
  }
  for (const [date, label] of [
    ['2026-12-25', 'The Nativity of the Lord'], ['2027-01-03', 'Epiphany'],
    ['2027-01-10', 'Baptism of the Lord'], ['2024-01-08', 'Baptism of the Lord'],
    ['2027-03-28', 'Easter Sunday'], ['2027-04-04', 'Divine Mercy Sunday'],
    ['2027-05-16', 'Pentecost Sunday'],
  ]) {
    const chapter = journeyChapters(journeyYear(date)).find(c => c.days.includes(date))!;
    assert.equal(feastDay(chapter, date), label);
  }
});

test('a live story choice lasts one day and replay keeps the original check-in', () => {
  for (const chapter of journeyChapters(2027)) {
    const date = chapter.days[0];
    if (!feastFor(chapter)) {
      assert.throws(() => addGift(emptySeasonal, chapter, date, 0));
      continue;
    }
    assert.throws(() => addGift(emptySeasonal, chapter, '2026-12-24', 0));
    assert.throws(() => addGift(emptySeasonal, chapter, date, 3));
    const chosen = addGift(emptySeasonal, chapter, date, 0);
    const [r] = routinesOn(chosen, date);
    assert.ok(r.title);
    assert.deepEqual(routinesOn(chosen, chapter.days[1]), []);
    const done = checkRoutine(chosen, r.id, date, date, true);
    assert.equal(addGift(done, chapter, date, 0), done);
    assert.equal(addGift(done, chapter, date, 1).routines.length, 2);
  }
});

test('the nine map targets fit and do not overlap at the narrowest map width', () => {
  const width = 228 / 100, height = 342 / 100;
  assert.equal(trailStops.length, 9);
  for (const [i, [x, y]] of trailStops.entries()) {
    assert.ok(x * width >= 22 && (100 - x) * width >= 22);
    assert.ok(y * height >= 22 && (100 - y) * height >= 22);
    assert.ok(trailStops.slice(i + 1).every(([a, b]) => Math.abs(x - a) * width >= 44 || Math.abs(y - b) * height >= 44));
  }
});
