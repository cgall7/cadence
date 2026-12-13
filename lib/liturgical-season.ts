// Page palettes follow the U.S. Catholic calendar. Holy Week keeps its violet
// palette through Holy Saturday. Dates describe local civil days, not instants.
export type Season = 'advent' | 'christmas' | 'ordinary' | 'lent' | 'easter';

export type LiturgicalSeason = Season | 'triduum';
export const seasonNames: Record<LiturgicalSeason, string> = {
  advent: 'Advent', christmas: 'Christmas', ordinary: 'Ordinary Time', lent: 'Lent',
  triduum: 'Easter Triduum', easter: 'Easter',
};

const day = 86_400_000;

function utc(year: number, month: number, day: number) {
  const date = new Date(0);
  return date.setUTCFullYear(year, month, day);
}

// Gregorian computus (Meeus/Jones/Butcher). Return Easter Sunday at UTC midnight.
export function easterSunday(year: number): number {
  const golden = year % 19;
  const century = Math.floor(year / 100);
  const remainder = year % 100;
  const correction = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3);
  const epact = (19 * golden + century - Math.floor(century / 4) - correction + 15) % 30;
  const weekday = (32 + 2 * (century % 4) + 2 * Math.floor(remainder / 4) - epact - remainder % 4) % 7;
  const adjustment = Math.floor((golden + 11 * epact + 22 * weekday) / 451);
  const date = epact + weekday - 7 * adjustment + 114;
  return utc(year, Math.floor(date / 31) - 1, date % 31 + 1);
}

export function christmasFeasts(year: number) {
  const januarySecond = utc(year, 0, 2);
  const epiphany = januarySecond + ((7 - new Date(januarySecond).getUTCDay()) % 7) * day;
  const baptism = epiphany + (new Date(epiphany).getUTCDate() >= 7 ? 1 : 7) * day;
  return { epiphany, baptism };
}

export function liturgicalSeasonForDate(iso: string): LiturgicalSeason {
  const date = new Date(iso + 'T00:00:00Z');
  const year = date.getUTCFullYear();
  const time = date.getTime();
  const christmas = utc(year, 11, 25);
  const lastAdventSunday = utc(year, 11, 24);
  const advent = lastAdventSunday - (21 + new Date(lastAdventSunday).getUTCDay()) * day;
  const { baptism } = christmasFeasts(year);
  if (time >= christmas || time <= baptism) return 'christmas';
  if (time >= advent) return 'advent';
  const easter = easterSunday(year);
  if (time >= easter && time <= easter + 49 * day) return 'easter';
  if (time >= easter - 3 * day && time < easter) return 'triduum';
  if (time >= easter - 46 * day && time < easter) return 'lent';
  return 'ordinary';
}

export function seasonForDate(iso: string): Season {
  const season = liturgicalSeasonForDate(iso);
  return season === 'triduum' ? 'lent' : season;
}

// Ordinal calendar day of the devotion, ending on the vigil of Michaelmas.
export function michaelDay(iso: string): number | null {
  const year = Number(iso.slice(0, 4));
  const date = Date.parse(iso + 'T00:00:00Z');
  if (date < utc(year, 7, 15) || date >= utc(year, 8, 29)) return null;
  return 1 + (date - utc(year, 7, 15)) / day;
}
