import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupSchema, dates, easternDate, emptyBackup, emptyDay, items, plan, shiftTrainingDate, totals, trainingWeek, type Backup } from '../lib/daybook.ts';
import { nextEasternMidnight } from '../lib/civil-date.ts';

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

test('the next day starts at Eastern midnight on short and long civil days', () => {
  assert.equal(nextEasternMidnight(new Date('2027-03-14T05:00:00Z')), Date.parse('2027-03-15T04:00:00Z'));
  assert.equal(nextEasternMidnight(new Date('2027-11-07T04:00:00Z')), Date.parse('2027-11-08T05:00:00Z'));
  assert.equal(nextEasternMidnight(new Date('2026-12-25T04:59:59.999Z')), Date.parse('2026-12-25T05:00:00Z'));
});

test('Training keeps the same weekday cycle after Advent and crosses civil year boundaries', () => {
  assert.deepEqual(trainingWeek('2027-01-01'), [
    '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02',
  ]);
  assert.equal(plan('2026-12-25'), plan('2027-01-01'));
  assert.equal(shiftTrainingDate('2026-12-25', 7), '2027-01-01');
  assert.equal(shiftTrainingDate('0001-01-03', -7), null);
  assert.equal(shiftTrainingDate('9999-12-26', 7), null);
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
