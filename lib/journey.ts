import { liturgicalSeasonForDate, michaelDay, type LiturgicalSeason } from './liturgical-season.ts';

function adventSunday(year: number) {
  const eve = new Date(0);
  eve.setUTCFullYear(year, 11, 24);
  eve.setUTCDate(24 - eve.getUTCDay() - 21);
  return eve;
}

export function adventStart(year: number) {
  return adventSunday(year).toISOString().slice(0, 10);
}

export function journeyYear(date: string) {
  const year = Number(date.slice(0, 4));
  return year + Number(date >= adventStart(year));
}

// Numbers identify Cadence destinations. The two unnumbered landmarks make
// winter Ordinary Time and the Paschal Triduum reachable on the same trail.
const itinerary = {
  advent: { title: 'Advent', number: 1, art: 'advent', note: 'With Mary, the Church waits for Christ. A new year begins on these four Sundays of prayer and preparation for Christmas.' },
  christmas: { title: 'Christmas', number: 2, art: 'christmas', note: 'God makes his home among us. From Christmas Eve through the Baptism of the Lord, the Church celebrates the child the shepherds found in Bethlehem.' },
  winter: { title: 'Ordinary Time', number: null, art: 'ordinary-winter', note: 'After the Baptism of the Lord, the Gospels bring us to the beginning of Jesus’ public ministry. Ordinary Time follows his footsteps until Ash Wednesday.' },
  lent: { title: 'Lent', number: 3, art: 'lent', note: 'Prayer, fasting and almsgiving make room for Christ. Lent leads from the ashes of Ash Wednesday to the evening Mass of the Lord’s Supper.' },
  triduum: { title: 'Easter Triduum', number: null, art: 'triduum', note: 'At the table, at the cross and beside the empty tomb, the Church keeps watch with Christ. These three holy days stretch from Thursday evening to Easter evening.' },
  easter: { title: 'Easter', number: 4, art: 'easter', note: 'At the Vigil the Church sings Alleluia again. The joy of the Resurrection fills fifty days, from Easter Sunday to the gift of the Holy Spirit at Pentecost.' },
  summer: { title: 'Ordinary Time', number: 5, art: 'ordinary-green', note: 'After Pentecost the Church returns to green. Sunday by Sunday, Jesus’ parables give us ways to love our neighbors in the middle of an ordinary week.' },
  michael: { title: 'St. Michael’s Lent', number: 6, art: 'michael', note: 'From the Assumption to the eve of the Archangels’ feast, this Franciscan devotion makes time for prayer and penance within Ordinary Time.' },
  autumn: { title: 'Ordinary Time', number: 7, art: 'autumn', note: 'The feast of the Archangels opens this stretch of the pilgrim road. As Advent draws near, the Church celebrates Christ the King on the final Sunday of the year.' },
} as const;

type Part = keyof typeof itinerary;
const parts = Object.keys(itinerary) as Part[];

export function yearPart(date: string): Part {
  const season: LiturgicalSeason = liturgicalSeasonForDate(date);
  if (season !== 'ordinary') return season;
  if (michaelDay(date) !== null) return 'michael';
  if (date.slice(5) >= '09-29') return 'autumn';
  // The first stretch of Ordinary Time always precedes April. Pentecost is in May or June.
  return date.slice(5, 7) < '04' ? 'winter' : 'summer';
}

export type Chapter = (typeof itinerary)[Part] & { part: Part; position: number; days: string[] };

// The arrival and preloader must request the same full-size landscape.
export const chapterScene = (part: Part) => '/images/pilgrim-' + part + '.webp';

export function journeyChapters(year: number) {
  const end = year === 10000 ? new Date('+010000-01-01T00:00:00Z') : adventSunday(year);
  const cursor = year === 1 ? new Date('0001-01-01T00:00:00Z') : adventSunday(year - 1);
  const chapters: Chapter[] = [];
  for (; cursor < end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    const date = cursor.toISOString().slice(0, 10);
    const part = yearPart(date);
    if (chapters.at(-1)?.part !== part) {
      chapters.push({ ...itinerary[part], part, position: parts.indexOf(part), days: [] });
    }
    chapters.at(-1)!.days.push(date);
  }
  return chapters;
}

// The pin centres and travelling light share the painting’s coordinate system.
export const trailSize = { width: 600, height: 900 };
export const trailStart = [138, 124] as const;
export const trailLegs = [
  [[165,132],[150,146],[175,154],[235,158],[342,164],[409,171],[438,179],[447,187],[438,193]],
  [[413,199],[311,207],[232,213],[180,221],[145,218],[111,225],[84,235],[72,241]],
  [[63,250],[80,258],[115,265],[162,270],[217,280],[243,291],[358,297],[435,306],[484,320],[501,335]],
  [[489,345],[432,355],[353,367],[297,382]],
  [[262,394],[192,403],[166,413],[176,421],[202,430],[174,455],[119,477]],
  [[148,488],[137,494],[151,498],[178,506],[237,514],[366,519],[412,526],[431,534]],
  [[444,541],[422,550],[367,557],[305,562],[243,571],[203,579],[184,587],[199,596]],
  [[220,614],[194,634],[246,647],[266,655],[248,661],[183,674],[151,687],[150,696],[171,705],[268,723],[286,729],[332,733],[404,733]],
] as const;
export const trailStops = [trailStart, ...trailLegs.map(leg => leg[leg.length - 1])]
  .map(([x, y]) => [100 * x / trailSize.width, 100 * y / trailSize.height]);
