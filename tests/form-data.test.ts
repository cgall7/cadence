import assert from "node:assert/strict";
import test from "node:test";
import type { Entry, HealthState } from "../lib/form-data";
// @ts-ignore Node's built-in TypeScript runner requires explicit extensions.
import { compareEntriesChronologically, convertWeight, dateKey, emptyState, indexJournalEntries, isCalendarDate, MAX_CALENDAR_DATE, MIN_CALENDAR_DATE, parseDay, shiftDay, totals, totalsForDay, weightLimit } from "../lib/form-data.ts";
// @ts-ignore Node's built-in TypeScript runner requires explicit extensions.
import { parseJournalState } from "../lib/journal-schema.ts";

const day = "2026-10-30";
const makeEntry = (id: string, overrides: Partial<Entry> = {}): Entry => ({ id, date: day, type: "food", name: "A portion", calories: 10, protein: 0.1, carbs: 0.1, fat: 0.1, meal: "Lunch", createdAt: day + "T12:00:00.000Z", ...overrides });

test("decimal nutrition and hydration totals reach the exact displayed goal", () => {
  const entries = Array.from({ length: 10 }, (_, index) => makeEntry(String(index)));
  entries.push(makeEntry("water-1", { type: "water", amount: 0.7 }), makeEntry("water-2", { type: "water", amount: 0.1 }), makeEntry("water-3", { type: "water", amount: 0.1 }));
  entries.push(makeEntry("exercise", { type: "exercise", calories: 100, duration: 30 }));
  entries.push(makeEntry("another-day", { date: "2026-10-29", calories: 5000, protein: 500 }));
  const actual = totals(entries, day);
  assert.equal(actual.protein, 1);
  assert.equal(actual.carbs, 1);
  assert.equal(actual.fat, 1);
  assert.equal(actual.water, 0.9);
  assert.equal(actual.calories, 100);
  assert.equal(actual.burned, 100);
  assert.equal(actual.minutes, 30);
});

test("out-of-order same-day check-ins use their actual creation time", () => {
  const latest = makeEntry("latest", { type: "weight", amount: 165, createdAt: day + "T08:30:00Z" });
  const earlier = makeEntry("earlier", { type: "weight", amount: 166, createdAt: day + "T10:00:00+02:00" });
  const backdated = makeEntry("backdated", { date: "2026-10-29", type: "weight", amount: 167, createdAt: day + "T20:00:00Z" });
  const sorted = [latest, earlier, backdated].sort(compareEntriesChronologically);
  assert.deepEqual(sorted.map(entry => entry.id), ["backdated", "earlier", "latest"]);
});

test("the dated journal index preserves daily totals and the chronological weight history", () => {
  const previous = shiftDay(day, -1);
  const entries = [
    makeEntry("latest-weight", { type: "weight", amount: 165, createdAt: day + "T08:30:00Z" }),
    makeEntry("today-food"),
    makeEntry("previous-food", { date: previous, calories: 200 }),
    makeEntry("water", { type: "water", amount: 0.3 }),
    makeEntry("earlier-weight", { type: "weight", amount: 167, createdAt: day + "T10:00:00+02:00" }),
  ];
  const index = indexJournalEntries(entries);
  assert.deepEqual(index.entriesOn(day).map(entry => entry.id), ["latest-weight", "today-food", "water", "earlier-weight"]);
  assert.deepEqual(index.weights.map(entry => entry.id), ["earlier-weight", "latest-weight"]);
  assert.equal(entries[0].id, "latest-weight");
  for (const date of [previous, day, shiftDay(day, 1)]) {
    assert.deepEqual(totalsForDay(index.entriesOn(date)), totals(entries, date));
  }
});

test("changing weight units preserves check-in precision through repeated switches", () => {
  let value = 163.7;
  for (let index = 0; index < 100; index++) value = convertWeight(convertWeight(value, "lb", "kg"), "kg", "lb");
  assert.ok(Math.abs(value - 163.7) < 1e-10);
  assert.equal(convertWeight(163.7, "lb", "lb"), 163.7);
  assert.ok(Math.abs(convertWeight(100, "lb", "kg") - 45.359237) < 1e-10);
});

test("valid boundary weights and sub-kilogram goals survive conversion and journal validation", () => {
  for (const unit of ["lb", "kg"] as const) {
    const state = emptyState();
    state.profile.unit = unit;
    state.profile.weightGoal = 1;
    state.entries = [makeEntry("weight", { type: "weight", amount: 2000 })];
    parseJournalState(state);
    const other = unit === "lb" ? "kg" : "lb";
    const converted: HealthState = { ...state, profile: { ...state.profile, unit: other, weightGoal: convertWeight(state.profile.weightGoal, unit, other) }, entries: state.entries.map(entry => ({ ...entry, amount: convertWeight(entry.amount!, unit, other) })) };
    assert.doesNotThrow(() => parseJournalState(converted));
    converted.profile.weightGoal = weightLimit(other);
    converted.entries[0].amount = weightLimit(other);
    assert.doesNotThrow(() => parseJournalState(converted));
    converted.entries[0].amount = weightLimit(other) + 1;
    assert.throws(() => parseJournalState(converted));
  }
});

test("calendar navigation handles leap days and bounds without rolling invalid dates", () => {
  assert.equal(isCalendarDate("2024-02-29"), true);
  assert.equal(isCalendarDate("2026-02-29"), false);
  assert.equal(isCalendarDate("2026-04-31"), false);
  assert.equal(isCalendarDate("10000-01-01"), false);
  assert.equal(Number.isNaN(parseDay("2026-02-29").getTime()), true);
  assert.equal(shiftDay("2024-03-01", -1), "2024-02-29");
  assert.equal(shiftDay(MIN_CALENDAR_DATE, -7), MIN_CALENDAR_DATE);
  assert.equal(shiftDay(MAX_CALENDAR_DATE, 7), MAX_CALENDAR_DATE);
  assert.throws(() => shiftDay("2026-02-29", 1));
  assert.throws(() => shiftDay(day, 0.5));
  assert.equal(dateKey(parseDay(MIN_CALENDAR_DATE)), MIN_CALENDAR_DATE);
});

test("date navigation remains calendar-correct across timezone and DST changes", () => {
  const original = process.env.TZ;
  try {
    process.env.TZ = "America/New_York";
    assert.equal(shiftDay("2026-03-07", 2), "2026-03-09");
    assert.equal(shiftDay("2026-10-31", 2), "2026-11-02");
    assert.equal(dateKey(new Date("2026-10-30T01:00:00Z")), "2026-10-29");
    process.env.TZ = "Pacific/Apia";
    // This timezone skipped Dec 30 in 2011, but imported calendar dates stay intact.
    assert.equal(shiftDay("2011-12-29", 1), "2011-12-30");
    assert.equal(shiftDay("2011-12-31", -1), "2011-12-30");
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});
