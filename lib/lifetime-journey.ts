import { filledSets, type DaybookRecords } from './daybook.ts';
import { journeyYear } from './journey.ts';
import { liturgicalSeasonForDate, seasonNames } from './liturgical-season.ts';
import type { SeasonalData } from './season-routines.ts';

type SeasonSummary = { name: string; days: number; latest: string; routines: Set<string> };

export function lifetimeJourney(records: DaybookRecords, seasonal: SeasonalData, today: string) {
  const days = new Map<string, SeasonSummary>();
  const seasons = new Map<string, SeasonSummary>();
  let checkIns = 0;

  function record(date: string, checks: number, routine?: string) {
    if (date > today) return;
    checkIns += checks;
    let row = days.get(date);
    if (!row) {
      const name = seasonNames[liturgicalSeasonForDate(date)];
      const key = name + ' ' + journeyYear(date);
      row = seasons.get(key) ?? { name, days: 0, latest: date, routines: new Set<string>() };
      row.days++;
      if (date > row.latest) row.latest = date;
      seasons.set(key, row);
      days.set(date, row);
    }
    if (routine) row.routines.add(routine);
  }
  for (const [date, day] of Object.entries(records.days)) {
    const completed = Object.keys(day.checks).length;
    if (completed || day.note.trim() || Object.values(day.lifts).some(sets => filledSets(sets).length > 0)) {
      record(date, completed);
    }
  }
  for (const date of Object.keys(records.prayers ?? {})) record(date, 1);
  for (const routine of seasonal.routines) {
    for (const date of routine.checked) record(date, 1, routine.season);
  }
  return {
    days: days.size,
    activityDates: [...days.keys()].sort(),
    checkIns,
    seasons: [...seasons.values()].sort((a, b) => b.latest.localeCompare(a.latest))
      .map(season => ({ ...season, routines: [...season.routines].sort() })),
  };
}
