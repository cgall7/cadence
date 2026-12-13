import assert from 'node:assert/strict';
import { test } from 'node:test';
import { affectsDaybook, changeDay, readDaybook } from '../lib/daybook-storage.ts';
import { dates, dayProgress, emptyDay, storageKey } from '../lib/daybook.ts';
import { lifetimeJourney } from '../lib/lifetime-journey.ts';
import { emptySeasonal } from '../lib/season-routines.ts';

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: i => [...values.keys()][i] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: key => { values.delete(key); },
    clear: () => { values.clear(); },
  };
}

test('movement outside Advent has its own records and appears in Journey and Progress', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-28T12:00:00Z') });
  const storage = memoryStorage();
  const advent = JSON.stringify({ version: 1, days: { [dates[0]]: { ...emptyDay, note: 'Reflection' } } });
  storage.setItem(storageKey, advent);
  const day = '2026-11-02';
  const mark = () => ({ ...emptyDay, checks: { movement: true as const } });
  await Promise.all([changeDay(storage, day, mark), changeDay(storage, '2026-11-03', mark)]);
  const records = readDaybook(storage);
  assert.equal(storage.getItem(storageKey), advent);
  assert.equal(records.days[dates[0]].note, 'Reflection');
  assert.equal(dayProgress(records, emptySeasonal, day).recorded, true);
  assert.deepEqual(lifetimeJourney(records, emptySeasonal, dates[0]).activityDates, [day, '2026-11-03', dates[0]]);
  await changeDay(storage, day, () => emptyDay);
  assert.equal(readDaybook(storage).days[day], undefined);
  assert.equal(readDaybook(storage).days['2026-11-03'].checks.movement, true);
  assert.equal(affectsDaybook(storage.key(1)), true);
  assert.equal(affectsDaybook('cadence.seasonal.v1'), false);
});

test('an Advent change retains older backup fields and unrelated entries', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-28T12:00:00Z') });
  const storage = memoryStorage();
  const saved = { version: 1, seasonal: emptySeasonal, days: { [dates[1]]: { ...emptyDay, note: 'Keep me' } } };
  storage.setItem(storageKey, JSON.stringify(saved));
  await changeDay(storage, dates[0], day => ({ ...day, checks: { action: true } }));
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)!), {
    ...saved, days: { ...saved.days, [dates[0]]: { ...emptyDay, checks: { action: true } } },
  });
});

test('invalid dates, future changes and corrupt Advent data leave storage intact', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-28T12:00:00Z') });
  const storage = memoryStorage();
  const mark = () => ({ ...emptyDay, checks: { movement: true as const } });
  await assert.rejects(changeDay(storage, '2027-02-30', mark), /valid day/);
  await assert.rejects(changeDay(storage, '9999-12-31', mark), /not opened/);
  assert.equal(storage.length, 0);
  storage.setItem(storageKey, '{');
  await assert.rejects(changeDay(storage, dates[0], mark), SyntaxError);
  assert.equal(storage.getItem(storageKey), '{');
});

test('feast and movement checks compose in either order and preserve Advent', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2027-03-28T12:00:00Z') });
  const storage = memoryStorage();
  const original = JSON.stringify({ version: 1, days: { [dates[2]]: { ...emptyDay, note: 'Reflection' } } });
  storage.setItem(storageKey, original);
  const mark = (date: string, id: string) => changeDay(storage, date, day =>
    ({ ...day, checks: { ...day.checks, [id]: true } }));
  for (const date of ['2026-12-25', '2027-03-28']) {
    const first = date.endsWith('25') ? 'movement' : 'feast';
    await mark(date, first);
    await mark(date, first === 'feast' ? 'movement' : 'feast');
    const records = readDaybook(storage);
    assert.deepEqual(records.days[date].checks, { movement: true, feast: true });
    assert.deepEqual(dayProgress(records, emptySeasonal, date), { done: 1, total: 1, recorded: true });
    await changeDay(storage, date, day => ({ ...day, checks: { movement: true } }));
    assert.deepEqual(readDaybook(storage).days[date].checks, { movement: true });
    await changeDay(storage, date, () => emptyDay);
    assert.equal(readDaybook(storage).days[date], undefined);
  }
  await assert.rejects(mark('2027-03-29', 'feast'), /not opened/);
  await assert.rejects(mark('2027-03-27', 'feast'), /check-ins/);
  assert.equal(storage.getItem(storageKey), original);
  assert.equal(storage.length, 1);
  assert.ok(affectsDaybook('cadence.feast.v1.2026-12-25'));
});
