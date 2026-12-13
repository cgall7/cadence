import { feastAction } from './feast-actions.ts';
import { z } from 'zod';
import { routinesOn, seasonalSchema, type SeasonalData } from './season-routines.ts';
import { actions, commitments, dailyAdventActions, training } from './advent-content.ts';
import { dateObject } from './civil-date.ts';

export { dateLabel, dateObject, easternDate } from './civil-date.ts';

export const categories = ['Spiritual', 'Physical', 'Mental', 'Family'];
export const dates = Object.keys(actions).sort();
export const first = dates[0];
export const last = dates.at(-1)!;
export const plan = (date: string) => training[dateObject(date).getUTCDay()];
export const items = (date: string) => commitments.filter(item => item.id !== 'hallow' || date !== first);

export function shiftTrainingDate(date: string, days: number) {
  const value = dateObject(date);
  value.setUTCDate(value.getUTCDate() + days);
  const year = value.getUTCFullYear();
  if (year < 1 || year > 9999) return null;
  return value.toISOString().slice(0, 10);
}

export function trainingWeek(date: string) {
  const offset = dateObject(date).getUTCDay();
  return Array.from({ length: 7 }, (_, i) => shiftTrainingDate(date, i - offset))
    .filter((day): day is string => day !== null);
}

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
// Legacy backups contain the full family plan. A fresh device starts with
// one daily action. The optional calendar lives outside the v1 backup.
export type DaybookRecords = Pick<Backup, 'days'> & {
  familyDays?: string[];
  // Daily prayer is independent of both the family program and a user's
  // editable seasonal commitments. The original v1 backup stays readable.
  prayers?: Record<string, true>;
};
export type Day = z.infer<typeof daySchema>;
export type LiftSet = z.infer<typeof setSchema>;
export const emptyDay: Day = { checks: {}, note: '', lifts: {} };
export const emptyBackup: Backup = { version: 1, days: {} };
export const emptySets: LiftSet[] = Array.from({ length: 3 }, () => ({ weight: '', reps: '' }));
export const filledSets = (sets: LiftSet[]) => sets.filter(set => set.weight !== '' && Number(set.reps) > 0);
export const storageKey = 'cadence.daybook.v1';

export function familyRoutine(records: DaybookRecords, date: string) {
  if (!dates.includes(date)) return false;
  if (!records.familyDays || records.familyDays.includes(date)) return true;
  // A saved check from an older client must always be visible and reversible.
  return Object.keys(records.days[date]?.checks ?? {}).some(id => id !== 'movement' && id !== 'action');
}

export function adventAction(records: DaybookRecords, date: string) {
  return (familyRoutine(records, date) ? actions : dailyAdventActions)[date];
}

export function adventItems(records: DaybookRecords, date: string) {
  const full = familyRoutine(records, date);
  return items(date).filter(item => full || item.id === 'action');
}

export function familyChangeDate(records: DaybookRecords, today: string) {
  if (!dates.includes(today)) return;
  const next = dates[dates.indexOf(today) + 1];
  const pending = next && familyRoutine(records, today) !== familyRoutine(records, next);
  const checks = records.days[today]?.checks ?? {};
  return pending || Object.keys(checks).some(id => id !== 'movement') ? next : today;
}

export function dayProgress(records: DaybookRecords, seasonal: SeasonalData, date: string) {
  const advent = dates.includes(date);
  const base = advent ? adventItems(records, date) : feastAction(date) ? [{ id: 'feast' }] : [];
  const routines = routinesOn(seasonal, date);
  const entry = records.days[date];
  return {
    done: base.filter(item => entry?.checks[item.id]).length + routines.filter(r => r.checked.includes(date)).length,
    total: base.length + routines.length,
    recorded: Boolean(records.prayers?.[date] || (!familyRoutine(records, date) && entry?.checks.movement) || entry?.note.trim() ||
      Object.values(entry?.lifts ?? {}).some(sets => filledSets(sets).length)),
  };
}

export function totals(backup: DaybookRecords, today: string, category?: string) {
  let planned = 0;
  let done = 0;
  for (const date of dates.filter(date => date <= today)) {
    for (const item of adventItems(backup, date)) {
      if (category && item.category !== category) continue;
      planned++;
      if (backup.days[date]?.checks[item.id]) done++;
    }
  }
  return { planned, done };
}
