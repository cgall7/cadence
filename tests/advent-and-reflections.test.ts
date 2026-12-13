import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actions, dailyAdventActions } from '../lib/advent-content.ts';
import { adventAction, dates, dayProgress, emptyDay, familyChangeDate, familyRoutine, storageKey, totals } from '../lib/daybook.ts';
import { affectsDaybook, changeDay, changeFamilyRoutine, readDaybook } from '../lib/daybook-storage.ts';
import { lifetimeJourney } from '../lib/lifetime-journey.ts';
import { emptySeasonal } from '../lib/season-routines.ts';

function local() {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear(),
  } satisfies Storage;
}

test('new Advent starts with one invitation per day and never opts in through a check-in', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  const storage = local();
  const records = readDaybook(storage);
  assert.equal(storage.length, 0);
  assert.deepEqual(Object.keys(dailyAdventActions), dates);
  assert.equal(new Set(Object.values(dailyAdventActions)).size, 26);
  for (const date of dates) {
    assert.equal(dayProgress(records, emptySeasonal, date).total, 1);
    assert.doesNotMatch(adventAction(records, date), /boys|wife|your kids|your children|skipp(ed|ing) coffee/i);
  }
  await changeDay(storage, dates[2], day => ({ ...day, checks: { movement: true } }));
  const training = readDaybook(storage);
  assert.equal(familyChangeDate(training, dates[2]), dates[2]);
  assert.deepEqual(dayProgress(training, emptySeasonal, dates[2]), { total: 1, done: 0, recorded: true });
  await changeDay(storage, dates[2], day => ({ ...day, checks: { ...day.checks, action: true } }));
  assert.deepEqual(totals(readDaybook(storage), dates[2]), { planned: 3, done: 1 });
  assert.equal(familyChangeDate(readDaybook(storage), dates[2]), dates[3]);
  await assert.rejects(changeFamilyRoutine(storage, dates[2], true), /changed/);
  await changeFamilyRoutine(storage, dates[3], true);
  const switched = readDaybook(storage);
  assert.equal(adventAction(switched, dates[2]), dailyAdventActions[dates[2]]);
  assert.equal(adventAction(switched, dates[3]), actions[dates[3]]);
  assert.deepEqual(totals(switched, dates[3]), { planned: 17, done: 1 });
  assert.equal(switched.days[dates[2]].checks.movement, true);
});

test('the original Advent routine is preserved and switching never edits past wording or check-ins', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-02T12:00:00Z') });
  const storage = local();
  const original = JSON.stringify({ version: 1, days: { [dates[2]]: { ...emptyDay, checks: { action: true, hallow: true } } } });
  storage.setItem(storageKey, original);
  const before = readDaybook(storage);
  assert.ok(dates.every(date => familyRoutine(before, date)));
  assert.match(adventAction(before, dates[2]), /wife and boys/);
  assert.deepEqual(totals(before, dates[2]), { planned: 41, done: 2 });
  await changeFamilyRoutine(storage, dates[3], false);
  const after = readDaybook(storage);
  assert.equal(storage.getItem(storageKey), original);
  assert.equal(adventAction(after, dates[2]), actions[dates[2]]);
  assert.equal(adventAction(after, dates[3]), dailyAdventActions[dates[3]]);
  assert.equal(dayProgress(after, emptySeasonal, dates[3]).total, 1);
  assert.deepEqual(totals(after, dates[3]), { planned: 42, done: 2 });
  await changeFamilyRoutine(storage, dates[3], true);
  assert.equal(dayProgress(readDaybook(storage), emptySeasonal, dates[3]).total, 14);
  assert.equal(familyChangeDate({ days: { [dates[25]]: { ...emptyDay, checks: { action: true } } } }, dates[25]), undefined);
  assert.ok(affectsDaybook(storage.key(1)));
});

test('a private reflection independently opens, saves, and clears in any season', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2027-10-02T12:00:00Z') });
  const storage = local();
  const write = (date: string, note: string) => changeDay(storage, date, current => ({ ...current, note }));
  for (const date of ['2026-12-01', '2026-12-25', '2027-02-11', '2027-03-28', '2027-09-08']) {
    await write(date, 'Today I noticed a neighbor.');
    const saved = readDaybook(storage);
    assert.equal(saved.days[date].note, 'Today I noticed a neighbor.');
    assert.equal(dayProgress(saved, emptySeasonal, date).recorded, true);
    assert.deepEqual(lifetimeJourney(saved, emptySeasonal, date).activityDates, [date]);
    assert.equal(lifetimeJourney(saved, emptySeasonal, date).checkIns, 0);
    await write(date, '');
    assert.deepEqual(lifetimeJourney(readDaybook(storage), emptySeasonal, date).activityDates, []);
  }
  const date = '2027-03-28';
  await changeDay(storage, date, current => ({ ...current, checks: { feast: true } }));
  await write(date, 'Mary at the tomb');
  await changeDay(storage, date, current => ({ ...current, checks: { ...current.checks, movement: true } }));
  await assert.rejects(write(date, 'x'.repeat(10001)));
  await assert.rejects(write('2027-10-03', 'Future note'));
  assert.equal(readDaybook(storage).days[date].note, 'Mary at the tomb');
  await write(date, '');
  assert.deepEqual(readDaybook(storage).days[date].checks, { feast: true, movement: true });
  assert.equal(storage.getItem('cadence.reflection.v1.' + date), null);
  assert.ok(affectsDaybook('cadence.reflection.v1.' + date));
});
