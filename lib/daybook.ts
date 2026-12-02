import { z } from 'zod';
import { routinesOn, seasonalSchema, type SeasonalData } from './season-routines.ts';
import { actions, commitments, training } from './advent-content.ts';

export const categories = ['Spiritual', 'Physical', 'Mental', 'Family'];
export const dates = Object.keys(actions).sort();
export const first = dates[0];
export const last = dates.at(-1)!;
export const dateObject = (date: string) => new Date(date + 'T00:00:00Z');
export const dateLabel = (date: string) => dateObject(date).toLocaleDateString('en-US', {
  timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric',
});
export const easternDate = (now = new Date()) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(now);
export const plan = (date: string) => training[dateObject(date).getUTCDay()];
export const items = (date: string) => commitments.filter(item => item.id !== 'hallow' || date !== first);

const setSchema = z.object({
  weight: z.string().regex(/^(?:\d{1,5}(?:\.\d{0,3})?)?$/),
  reps: z.string().regex(/^\d{0,4}$/),
}).strict();
const daySchema = z.object({
  checks: z.record(z.literal(true)),
  note: z.string().max(10000),
  lifts: z.record(z.array(setSchema).length(3)),
}).strict();
export const backupSchema = z.object({
  version: z.literal(1),
  days: z.record(daySchema),
  seasonal: seasonalSchema.optional(),
}).strict().refine(({ days }) => Object.entries(days).every(([date, day]) =>
  dates.includes(date) &&
  Object.keys(day.checks).every(id => items(date).some(item => item.id === id)) &&
  Object.keys(day.lifts).every(exercise => plan(date).exercises.includes(exercise)),
), 'Invalid date, commitment, or exercise');

export type Backup = z.infer<typeof backupSchema>;
export type Day = z.infer<typeof daySchema>;
export type LiftSet = z.infer<typeof setSchema>;
export const emptyDay: Day = { checks: {}, note: '', lifts: {} };
export const emptyBackup: Backup = { version: 1, days: {} };
export const emptySets: LiftSet[] = Array.from({ length: 3 }, () => ({ weight: '', reps: '' }));
export const filledSets = (sets: LiftSet[]) => sets.filter(set => set.weight !== '' && Number(set.reps) > 0);
export const storageKey = 'cadence.daybook.v1';

export function dayProgress(backup: Backup, seasonal: SeasonalData, date: string) {
  const base = dates.includes(date) ? items(date) : [];
  const routines = routinesOn(seasonal, date);
  const entry = backup.days[date];
  return {
    done: base.filter(item => entry?.checks[item.id]).length + routines.filter(r => r.checked.includes(date)).length,
    total: base.length + routines.length,
    recorded: Boolean(entry?.note.trim() || Object.values(entry?.lifts ?? {}).some(sets => filledSets(sets).length)),
  };
}

export function totals(backup: Backup, today: string, category?: string) {
  let planned = 0;
  let done = 0;
  for (const date of dates.filter(date => date <= today)) {
    for (const item of items(date)) {
      if (category && item.category !== category) continue;
      planned++;
      if (backup.days[date]?.checks[item.id]) done++;
    }
  }
  return { planned, done };
}
