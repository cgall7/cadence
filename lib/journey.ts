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

function yearPart(date: string): Part {
  const season: LiturgicalSeason = liturgicalSeasonForDate(date);
  if (season !== 'ordinary') return season;
  if (michaelDay(date) !== null) return 'michael';
  if (date.slice(5) >= '09-29') return 'autumn';
  // The first stretch of Ordinary Time always precedes April. Pentecost is in May or June.
  return date.slice(5, 7) < '04' ? 'winter' : 'summer';
}

export type Chapter = (typeof itinerary)[Part] & { part: Part; position: number; days: string[] };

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

// Traced on a 768 × 512 view of journey-abbey.png. Each leg ends at a stop.
export const trailStart = [53, 69] as const;
export const trailLegs = [
  [[76, 81], [58, 87], [38, 95], [59, 99], [77, 104], [61, 111], [63, 117],
    [106, 125], [140, 129], [161, 139]],
  [[193, 146], [217, 155], [191, 161], [158, 172], [155, 178], [162, 183], [203, 193], [251, 205]],
  [[284, 211], [257, 219], [253, 222], [285, 229], [317, 237], [331, 243], [321, 252],
    [319, 258], [330, 261], [355, 258]],
  [[373, 248], [418, 248], [462, 240]],
  [[478, 239], [523, 251], [547, 246], [569, 229]],
  [[585, 234], [599, 240], [612, 246], [632, 255], [643, 262], [653, 268],
    [647, 281], [632, 296], [618, 305], [591, 313], [563, 323]],
  [[578, 332], [605, 346], [632, 360], [650, 373], [668, 385]],
  [[646, 396], [622, 403], [592, 418], [568, 432], [535, 445], [519, 457],
    [550, 466], [580, 477], [590, 482]],
] as const;
export const trailStops = [trailStart, ...trailLegs.map(leg => leg[leg.length - 1])]
  .map(([x, y]) => [100 * x / 768, 100 * y / 512]);
