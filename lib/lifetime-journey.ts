import { filledSets, type Backup } from './daybook.ts';
import { journeyYear } from './journey.ts';
import { liturgicalSeasonForDate, seasonNames } from './liturgical-season.ts';
import type { SeasonalData } from './season-routines.ts';

export function lifetimeJourney(backup: Backup, seasonal: SeasonalData, today: string) {
  const days = new Set<string>();
  const seasons = new Map<string, { season: string; dates: Set<string>; last: string; routines: Set<string> }>();
  let checkIns = 0;

  function record(date: string, checks: number, routine?: string) {
    if (date > today) return;
    days.add(date);
    checkIns += checks;
    const name = seasonNames[liturgicalSeasonForDate(date)];
    const key = name + ' ' + journeyYear(date);
    const row = seasons.get(key) ?? { season: name, dates: new Set<string>(), last: date, routines: new Set<string>() };
    row.dates.add(date);
    if (date > row.last) row.last = date;
    if (routine) row.routines.add(routine);
    seasons.set(key, row);
  }
  for (const [date, day] of Object.entries(backup.days)) {
    const completed = Object.keys(day.checks).length;
    if (completed || day.note.trim() || Object.values(day.lifts).some(sets => filledSets(sets).length > 0)) {
      record(date, completed);
    }
  }
  for (const routine of seasonal.routines) {
    for (const date of routine.checked) record(date, 1, routine.season);
  }
  return {
    days: days.size,
    activityDates: [...days].sort(),
    checkIns,
    seasons: [...seasons.values()].sort((a, b) => b.last.localeCompare(a.last)).map(s => ({
      name: s.season, days: s.dates.size, latest: s.last, routines: [...s.routines].sort(),
    })),
  };
}
