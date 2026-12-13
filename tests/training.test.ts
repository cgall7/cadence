import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { backupSchema, dayProgress, emptyDay, familyChangeDate, familyRoutine, shiftTrainingDate, storageKey, totals } from '../lib/daybook.ts';
import { affectsDaybook, changeDay, changePrayer, readDaybook } from '../lib/daybook-storage.ts';
import { chapterScene, journeyChapters } from '../lib/journey.ts';
import { lifetimeJourney } from '../lib/lifetime-journey.ts';
import { emptySeasonal } from '../lib/season-routines.ts';
import { practiceRelease } from '../lib/season-plan.ts';
import { dailyPrayer, prayerReleased, trainingDay, trainingTotals } from '../lib/training.ts';

function local() {
  const values = new Map<string,string>();
  return {
    get length() { return values.size; },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear(),
  } satisfies Storage;
}

test('every civil day has a local illustrated practice and an original prayer with a Scripture reference', () => {
  const art = new Set<string>();
  const prayers = new Set<string>();
  const titles = new Set<string>();
  for (let year = 2024; year <= 2050; year++) {
    for (const chapter of journeyChapters(year)) {
      assert.ok(existsSync(new URL('../public' + chapterScene(chapter.part), import.meta.url)));
      for (const date of chapter.days) {
        const { movement, art: painting, prayer } = trainingDay({ days: {} }, date);
        assert.ok(movement.title && painting && prayer.title && prayer.words && prayer.invitation, date);
        assert.match(prayer.reference, /\d+:\d+/);
        assert.ok(prayer.words.length <= 160, date);
        prayers.add(prayer.words);
        titles.add(prayer.title);
        art.add(painting);
        art.add(prayer.art);
      }
    }
  }
  assert.equal(art.size, 27);
  assert.equal(prayers.size, 72);
  assert.equal(titles.size, prayers.size);
  for (const name of art) assert.ok(existsSync(new URL('../public/images/' + name + '.webp', import.meta.url)), name);
});

test('special prayers follow the movable feasts and the U.S. January calendar', () => {
  for (const [date, title] of Object.entries({
    '2026-12-13': 'A spark of joy', '2026-12-24': 'At the door', '2026-12-25': 'Welcome, Jesus',
    '2027-01-01': 'With Mary', '2027-01-03': 'Follow the star', '2027-01-10': 'At the Jordan',
    '2024-01-07': 'Follow the star', '2024-01-08': 'At the Jordan',
    '2027-02-10': 'Return to me', '2027-03-21': 'Walk with Jesus',
    '2027-03-25': 'At the basin', '2027-03-26': 'At the cross', '2027-03-27': 'Keep vigil',
    '2027-03-28': 'He is risen', '2027-04-04': 'Divine Mercy', '2027-04-18': 'The Good Shepherd',
    '2027-05-16': 'Come, Holy Spirit',
    '2027-11-21': 'Christ the King',
  })) assert.equal(dailyPrayer(date).title, title, date);
});

test('each weekday pairs a different movement painting with a gentler option and an intention', () => {
  const week = Array.from({ length: 7 }, (_, i) => trainingDay({ days: {} }, shiftTrainingDate('2026-12-13', i)!));
  for (const field of ['art', 'alt', 'option', 'intention'] as const) {
    const values = week.map(day => day.ideas[field]);
    assert.ok(values.every(value => value.trim()));
    assert.equal(new Set(values).size, 7, field);
  }
  assert.equal(week[0].movement.kind, 'rest');
  assert.equal(week[3].movement.title, 'Lower-body strength');
  assert.equal(week[3].art, 'training-steps');
  assert.equal(week[5].art, 'training-iron');
});

test('the seasonal prayer pictures follow the story and the movable Sunday dates', () => {
  for (const [date, picture] of Object.entries({
    '2026-12-17': 'annunciation', '2026-12-19': 'visitation', '2026-12-24': 'at-the-door',
    '2026-12-25': 'nativity', '2026-12-26': 'scene-christmas', '2027-01-03': 'gifts',
    '2027-03-26': 'calvary', '2027-03-28': 'garden-dawn', '2027-03-29': 'risen',
    '2027-04-11': 'emmaus', '2027-04-18': 'shepherd', '2027-05-16': 'pentecost',
    '2028-04-16': 'garden-dawn', '2028-05-07': 'shepherd', '2028-06-04': 'pentecost',
  })) assert.equal(dailyPrayer(date).art, picture, date);
  for (const start of ['2026-12-13', '2026-12-25', '2027-02-21', '2027-03-28']) {
    const week = Array.from({ length: 7 }, (_, i) => dailyPrayer(shiftTrainingDate(start, i)!).art);
    assert.ok(new Set(week).size >= 4, start);
  }
});

test('Training previews honor Journey’s seven-day release for the entire chapter, including the Triduum', () => {
  for (let year = 2024; year <= 2050; year++) {
    for (const chapter of journeyChapters(year)) {
      const released = practiceRelease(chapter.days[0]);
      const before = shiftTrainingDate(released, -1)!;
      for (const date of chapter.days) {
        assert.equal(prayerReleased(date, before), false, date);
        assert.equal(prayerReleased(date, released), true, date);
        assert.equal(prayerReleased(date, date), true, date);
      }
    }
  }
  assert.equal(trainingDay({ days: {} }, '2026-12-25', '2026-12-17').prayer.words, '');
  assert.equal(trainingDay({ days: {} }, '2026-12-25', '2026-12-18').prayer.art, 'nativity');
});

test('the first prayer never creates, locks or opts a fresh install into the Advent family routine', async ({ mock }) => {
  const date = '2026-12-13';
  mock.timers.enable({ apis: ['Date'], now: new Date(date + 'T16:00:00Z') });
  const storage = local();
  changePrayer(storage, date, true);
  assert.equal(storage.length, 1);
  assert.ok(affectsDaybook(storage.key(0)));
  assert.equal(storage.getItem(storageKey), null);
  const records = readDaybook(storage);
  assert.equal(familyRoutine(records, date), false);
  assert.equal(familyChangeDate(records, date), date);
  assert.deepEqual(dayProgress(records, emptySeasonal, date), { done: 0, total: 1, recorded: true });
  assert.deepEqual(trainingTotals(records, date), { physical: 0, spiritual: 1, both: 0 });
  await changeDay(storage, date, entry => ({ ...entry, note: 'Keep me', checks: { movement: true } }));
  assert.equal(trainingDay(readDaybook(storage), date).both, true);
  assert.equal(familyRoutine(readDaybook(storage), date), false);
  changePrayer(storage, date, false);
  assert.equal(readDaybook(storage).days[date].note, 'Keep me');
  assert.equal(trainingDay(readDaybook(storage), date).physical, true);
  assert.equal(backupSchema.safeParse(JSON.parse(storage.getItem(storageKey)!)).success, true);
});

test('prayer, undo and replay leave a prior Advent backup byte-identical and count both tracks once', ({ mock }) => {
  const date = '2026-12-13';
  mock.timers.enable({ apis: ['Date'], now: new Date(date + 'T16:00:00Z') });
  const storage = local();
  const raw = JSON.stringify({ version: 1, days: { [date]: {
    ...emptyDay, note: 'Family prayer', checks: { movement: true, examen: true },
  } } });
  storage.setItem(storageKey, raw);
  const prior = totals(readDaybook(storage), date);
  changePrayer(storage, date, true);
  changePrayer(storage, date, true);
  const records = readDaybook(storage);
  assert.equal(familyRoutine(records, date), true);
  assert.deepEqual(totals(records, date), prior);
  assert.equal(lifetimeJourney(records, emptySeasonal, date).checkIns, 3);
  assert.equal(lifetimeJourney(records, emptySeasonal, date).days, 1);
  assert.deepEqual(trainingTotals(records, date), { physical: 1, spiritual: 1, both: 1 });
  assert.deepEqual(trainingTotals(records, '2026-12-12'), { physical: 0, spiritual: 0, both: 0 });
  changePrayer(storage, date, false);
  assert.equal(storage.getItem(storageKey), raw);
  assert.equal(storage.length, 1);
});

test('movement, feast, private notes and prayer survive independent edits across dates', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2027-05-16T16:00:00Z') });
  const storage = local();
  const date = '2027-03-28';
  await changeDay(storage, date, entry => ({ ...entry, checks: { feast: true } }));
  changePrayer(storage, date, true);
  await changeDay(storage, date, entry => ({ ...entry, note: 'New life' }));
  await changeDay(storage, date, entry => ({ ...entry, checks: { ...entry.checks, movement: true } }));
  changePrayer(storage, '2027-03-29', true);
  const all = readDaybook(storage);
  assert.deepEqual(dayProgress(all, emptySeasonal, date), { total: 1, done: 1, recorded: true });
  assert.deepEqual(trainingTotals(all, '2027-03-29'), { physical: 1, spiritual: 2, both: 1 });
  assert.equal(lifetimeJourney(all, emptySeasonal, '2027-03-29').checkIns, 4);
  changePrayer(storage, date, false);
  assert.equal(readDaybook(storage).days[date].note, 'New life');
  assert.ok(readDaybook(storage).days[date].checks.feast);
  assert.equal(lifetimeJourney(readDaybook(storage), emptySeasonal, '2027-03-29').days, 2);
  changePrayer(storage, '2027-03-29', false);
  assert.deepEqual(lifetimeJourney(readDaybook(storage), emptySeasonal, '2027-03-29').activityDates, [date]);
});

test('invalid and future prayer writes are rejected and failed storage is never treated as saved', ({ mock }) => {
  const storage = local();
  mock.timers.enable({ apis: ['Date'], now: new Date('2027-01-01T04:59:59Z') });
  assert.throws(() => changePrayer(storage, '2027-02-29', true), /valid day/);
  assert.throws(() => changePrayer(storage, '2027-01-01', true), /opened/);
  assert.equal(storage.length, 0);
  mock.timers.tick(1000);
  changePrayer(storage, '2027-01-01', true);
  storage.setItem('cadence.prayer.v1.2026-12-32', '1');
  storage.setItem('cadence.prayer.v1.2026-12-30', 'false');
  storage.setItem('cadence.prayer.v1.__proto__', '1');
  storage.setItem = () => { throw new Error('quota'); };
  assert.throws(() => changePrayer(storage, '2026-12-31', true), /quota/);
  assert.deepEqual(readDaybook(storage).prayers, { '2027-01-01': true });
});
