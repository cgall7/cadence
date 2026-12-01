import assert from 'node:assert/strict';
import { test } from 'node:test';
import { journeyChapters } from '../lib/journey.ts';
import { beginPlan, categories, editPractice, planPractice, suggestion } from '../lib/season-plan.ts';
import { checkRoutine, emptySeasonal, routinesOn, routineTitle, seasonalSchema } from '../lib/season-routines.ts';

const chapters = journeyChapters(2027);
const advent = chapters[0];
const first = advent.days[0];
const day = advent.days[2];

test('each chapter offers two concrete defaults and a draft can be customized before beginning', () => {
  for (const chapter of chapters) for (const category of categories) assert(suggestion(chapter, category).length > 15);
  const drafted = editPractice(emptySeasonal, advent, 'Spiritual', '2026-09-01', 'Morning prayer');
  assert.equal(routinesOn(drafted, first).length, 0);
  const started = beginPlan(drafted, advent, '2026-09-01');
  assert.deepEqual(beginPlan(started, advent, first), started);
  assert.equal(routinesOn(started, first).length, 2);
  assert.equal(routineTitle(planPractice(started, advent, 'Spiritual')!, first), 'Morning prayer');
  assert.equal(routinesOn(started, chapters[1].days[0]).length, 0);
});

test('mid-season edits and resets retain dated check-ins, including a check made earlier today', () => {
  let data = beginPlan(emptySeasonal, advent, day);
  assert.equal(routinesOn(data, first).length, 0);
  const original = planPractice(data, advent, 'Physical')!;
  data = editPractice(data, advent, 'Physical', day, 'Chair stretches');
  data = checkRoutine(data, original.id, day, day, true);
  data = editPractice(data, advent, 'Physical', day, suggestion(advent, 'Physical'));
  const restored = seasonalSchema.parse(JSON.parse(JSON.stringify(data)));
  const row = planPractice(restored, advent, 'Physical')!;
  assert.equal(routineTitle(row, day), 'Chair stretches');
  assert.equal(routineTitle(row, advent.days[3]), original.title);
  assert.deepEqual(row.checked, [day]);
  assert.deepEqual(routinesOn(restored, '2027-12-01'), []);
  assert.throws(() => editPractice(data, advent, 'Physical', '2026-12-25', 'Late edit'));
});
