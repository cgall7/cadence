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
const paintings: Partial<Record<Part, string>> = {
  advent: 'advent-road', triduum: 'calvary', michael: 'lavender', autumn: 'cathedral',
};
export const chapterScene = (part: Part) => '/images/' + (paintings[part] ?? 'scene-' + part) + '.webp';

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
export const trailStart = [135, 128] as const;
export const trailLegs = [
  [[183, 140], [250, 149], [338, 149], [422, 135], [471, 132], [503, 142]],
  [[511, 151], [484, 163], [385, 176], [272, 189], [204, 201], [179, 214], [203, 229]],
  [[222, 246], [275, 261], [337, 273], [350, 290], [388, 304], [457, 313]],
  [[486, 321], [499, 334], [482, 345], [404, 355], [357, 345], [311, 346], [258, 374]],
  [[217, 390], [227, 404], [312, 421], [351, 435], [364, 448], [351, 463], [247, 486], [263, 507], [228, 518], [167, 525]],
  [[118, 540], [101, 556], [111, 571], [169, 582], [281, 601], [354, 617], [386, 639]],
  [[381, 649], [358, 663], [257, 678], [181, 696]],
  [[156, 711], [161, 728], [216, 742], [300, 752], [369, 754], [447, 770]],
] as const;
export const trailStops = [trailStart, ...trailLegs.map(leg => leg[leg.length - 1])]
  .map(([x, y]) => [100 * x / trailSize.width, 100 * y / trailSize.height]);
