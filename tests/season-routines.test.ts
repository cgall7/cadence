import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptySeasonal, saveRoutine, checkRoutine, seasonalSchema } from '../lib/season-routines.ts';
const id = '4ebc3fb1-071c-4854-89df-4d8da25c36a1';
const fields = { season: 'St. Michael’s Lent', title: 'Evening prayer', start: '2027-08-15', end: '2027-09-28' };

test('date-bounded routines retain their identity and history through edits and backup', () => {
  const data = saveRoutine(emptySeasonal, id, fields);
  const checked = checkRoutine(data, id, fields.start, fields.start, true);
  const edited = saveRoutine(checked, id, { ...fields, title: 'Family prayer' });
  assert.deepEqual(edited.routines[0].checked, [fields.start]);
  assert.deepEqual(seasonalSchema.parse(JSON.parse(JSON.stringify(edited))), edited);
  assert.throws(() => saveRoutine(edited, id, { ...fields, start: '2027-08-16' }));
  assert.deepEqual(checkRoutine(edited, id, fields.start, fields.start, false).routines[0].checked, []);
});

test('invalid dates, inverted schedules, future completions and duplicate IDs are rejected', () => {
  assert.throws(() => saveRoutine(emptySeasonal, id, { ...fields, start: '2027-02-30' }));
  assert.throws(() => saveRoutine(emptySeasonal, id, { ...fields, end: '2027-01-01' }));
  const data = saveRoutine(emptySeasonal, id, fields);
  assert.throws(() => checkRoutine(data, id, '2027-08-16', fields.start, true));
  assert.throws(() => checkRoutine(data, id, '2027-08-01', fields.start, true));
  assert.equal(seasonalSchema.safeParse({ ...data, routines: [...data.routines, ...data.routines] }).success, false);
});
