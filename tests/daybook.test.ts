import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupSchema, dates, easternDate, emptyBackup, emptyDay, items, plan, totals, type Backup } from '../lib/daybook.ts';

test('Advent has 26 days with 25 separately tracked Hallow sessions', () => {
  assert.equal(dates.length, 26);
  assert.equal(dates[0], '2026-11-29');
  assert.equal(dates.at(-1), '2026-12-24');
  assert.equal(dates.filter(date => items(date).some(item => item.id === 'hallow')).length, 25);
  assert.match(plan(dates[0]).title, /rest/i);
  assert.match(plan(dates[1]).title, /basketball/i);
  assert.equal(plan(dates[2]).kind, 'strength');
  assert.equal(plan(dates.at(-1)!).kind, 'outdoors');
  assert.equal(plan(dates[6]).kind, 'incline');
});

test('day changes at midnight Eastern and progress excludes future entries', () => {
  assert.equal(easternDate(new Date('2026-11-30T04:59:59Z')), dates[0]);
  assert.equal(easternDate(new Date('2026-11-30T05:00:00Z')), dates[1]);
  const backup: Backup = {
    ...emptyBackup,
    days: {
      [dates[0]]: { ...emptyDay, checks: { action: true as const } },
      [dates[1]]: { ...emptyDay, checks: { hallow: true as const } },
    },
  };
  assert.deepEqual(totals(backup, dates[0]), { done: 1, planned: 13 });
  assert.deepEqual(totals(backup, dates[1]), { done: 2, planned: 27 });
  assert.equal(backup.days[dates[1]].checks.hallow, true);
});

test('backup round trip preserves checks, private notes and actual sets', () => {
  const liftDate = dates[2];
  const example = {
    version: 1,
    days: { [liftDate]: {
      checks: { movement: true },
      note: 'Private reflection',
      lifts: { [plan(liftDate).exercises[0]]: [
        { weight: '87.5', reps: '9' }, { weight: '90', reps: '' }, { weight: '', reps: '' },
      ] },
    } },
  };
  assert.deepEqual(backupSchema.parse(JSON.parse(JSON.stringify(example))), example);
  assert.equal(backupSchema.safeParse({
    version: 1, days: { [dates[0]]: { ...emptyDay, checks: { hallow: true } } },
  }).success, false);
});
