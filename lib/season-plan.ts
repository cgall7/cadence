import type { Chapter } from './journey.ts';
import { routineFields, routineTitle, type Routine, type SeasonalData } from './season-routines.ts';

export const categories = ['Spiritual', 'Physical'] as const;
export type Category = typeof categories[number];

const suggestions: Record<Chapter['part'], Record<Category, string>> = {
  advent: { Spiritual: 'Before your first task, pray “Come, Lord Jesus” and spend five minutes in silence.', Physical: 'Take a ten-minute walk or stretch break with your phone put away.' },
  christmas: { Spiritual: 'Read a few verses from the Nativity story in Luke 2 each evening.', Physical: 'Spend ten minutes moving with someone you love, in person or on a call.' },
  winter: { Spiritual: 'Read a few lines of the day’s Gospel and carry one phrase into your day.', Physical: 'Take a short movement break after lunch.' },
  lent: { Spiritual: 'Pray for someone in need and choose one small act of generosity today.', Physical: 'Set aside ten minutes for a quiet walk or seated movement.' },
  triduum: { Spiritual: 'Sit with today’s Gospel and keep a few minutes of silence with Jesus.', Physical: 'Make room for rest with five minutes of gentle stretching.' },
  easter: { Spiritual: 'Thank the risen Christ for one sign of new life you noticed today.', Physical: 'Spend ten minutes moving in the daylight.' },
  summer: { Spiritual: 'Pray the Our Father slowly and choose one line to live out today.', Physical: 'Step away from your usual seat for a short walk or movement break.' },
  michael: { Spiritual: 'Pray the Saint Michael prayer and name one place where you need courage.', Physical: 'Take a quiet movement break before your busiest part of the day.' },
  autumn: { Spiritual: 'At the end of the day, thank God for someone who helped you.', Physical: 'Take ten minutes to walk or stretch as your workday ends.' },
};

export function planPractice(data: SeasonalData, chapter: Chapter, category: Category) {
  return data.routines.find(r => r.plan?.firstDay === chapter.days[0] && r.plan.category === category);
}
export function followingPlan(data: SeasonalData, chapter: Chapter) {
  return data.routines.some(r => r.plan?.firstDay === chapter.days[0] && !r.plan.draft);
}

// Journey dates are civil days. UTC arithmetic keeps the seven-day window
// independent of daylight saving changes in the app’s Eastern calendar.
export function practiceRelease(firstDay: string) {
  const day = new Date(firstDay + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() - 7);
  return day.toISOString().slice(0, 10);
}

function requireReleased(chapter: Chapter, today: string) {
  if (today < practiceRelease(chapter.days[0])) throw new Error('These practices open seven days before the season.');
}

export function suggestion(chapter: Chapter, category: Category) {
  return suggestions[chapter.part][category];
}

// A check already recorded today keeps the words that the person checked.
export function editFrom(chapter: Chapter, today: string, routine?: Routine) {
  if (today < chapter.days[0]) return chapter.days[0];
  if (routine?.checked.includes(today)) return chapter.days[chapter.days.indexOf(today) + 1];
  return today <= chapter.days.at(-1)! ? today : undefined;
}

function initialRoutine(chapter: Chapter, category: Category): Routine {
  return {
    id: crypto.randomUUID(), season: chapter.title, title: suggestion(chapter, category),
    start: chapter.days[0], end: chapter.days.at(-1)!, checked: [],
    plan: { firstDay: chapter.days[0], category, draft: true, revisions: [] },
  };
}

function replace(data: SeasonalData, routine: Routine): SeasonalData {
  const rows = data.routines;
  return { ...data, routines: rows.some(r => r.id === routine.id)
    ? rows.map(r => r.id === routine.id ? routine : r) : [...rows, routine] };
}

export function beginPlan(data: SeasonalData, chapter: Chapter, today: string) {
  requireReleased(chapter, today);
  if (today > chapter.days.at(-1)!) throw new Error('This season has ended.');
  for (const category of categories) {
    const r = planPractice(data, chapter, category) ?? initialRoutine(chapter, category);
    if (r.plan!.draft) data = replace(data, { ...r, start: today > r.start ? today : r.start, plan: { ...r.plan!, draft: false } });
  }
  return data;
}

export function editPractice(data: SeasonalData, chapter: Chapter, category: Category, today: string, title: string) {
  requireReleased(chapter, today);
  const r = planPractice(data, chapter, category) ?? initialRoutine(chapter, category);
  const from = editFrom(chapter, today, r);
  if (!from) throw new Error('No days left to edit.');
  const wording = routineFields.shape.title.parse(title);
  if (routineTitle(r, from) === wording) return data;
  const revisions = r.plan!.revisions.filter(change => change.from < from);
  revisions.push({ from, title: wording });
  return replace(data, { ...r, plan: { ...r.plan!, revisions } });
}
