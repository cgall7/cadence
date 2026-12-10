import { z } from 'zod';

const key = 'cadence.seasonal.v1';
export const seasonalChanged = 'cadence:seasonal-changed';
export const affectsSeasonalRoutines = (value: string | null) => value === null || value === key;
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}, 'Choose a valid date.');
export const routineFields = z.object({
  season: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(160),
  start: dateSchema,
  end: dateSchema,
}).strict();
const routineSchema = routineFields.extend({
  id: z.string().uuid(),
  plan: z.object({
    firstDay: dateSchema,
    category: z.enum(['Spiritual', 'Physical']),
    draft: z.boolean(),
    revisions: z.array(z.object({ from: dateSchema, title: routineFields.shape.title }).strict()),
  }).strict().optional(),
  checked: z.array(dateSchema),
}).strict().refine(r => r.start <= r.end && r.checked.every(d => r.start <= d && d <= r.end)
  && (!r.plan || (r.plan.firstDay <= r.start && (!r.plan.draft || r.checked.length === 0)
    && r.plan.revisions.every((v,i,a) => v.from >= r.plan!.firstDay && v.from <= r.end && (!i || a[i-1].from < v.from))))
  && new Set(r.checked).size === r.checked.length, 'Choose dates that include the saved check-ins.');

export const seasonalSchema = z.object({
  version: z.literal(1),
  routines: z.array(routineSchema),
}).strict().refine(v => new Set(v.routines.map(r => r.id)).size === v.routines.length, 'Duplicate commitment.');
export type SeasonalData = z.infer<typeof seasonalSchema>;
export type RoutineFields = z.infer<typeof routineFields>;
export const emptySeasonal: SeasonalData = { version: 1, routines: [] };

export type Routine = SeasonalData['routines'][number];

export function routinesOn(data: SeasonalData, date: string) {
  return data.routines.filter(r => !r.plan?.draft && r.start <= date && date <= r.end);
}

export function routineTitle(routine: Routine, date: string) {
  return routine.plan?.revisions.findLast(change => change.from <= date)?.title ?? routine.title;
}

export function readSeasonalRoutines(): SeasonalData {
  const raw = localStorage.getItem(key);
  return raw === null ? emptySeasonal : seasonalSchema.parse(JSON.parse(raw));
}
export function restoreSeasonalRoutines(value: unknown) {
  const validated = seasonalSchema.parse(value);
  localStorage.setItem(key, JSON.stringify(validated));
  window.dispatchEvent(new Event(seasonalChanged));
}
export function saveRoutine(data: SeasonalData, id: string, fields: RoutineFields): SeasonalData {
  const original = data.routines.find(r => r.id === id);
  if (original?.plan) throw new Error('Edit this commitment in Journey.');
  const routine = routineSchema.parse({ ...fields, id, checked: original?.checked ?? [] });
  return { ...data, routines: original ? data.routines.map(r => r.id === id ? routine : r) : [...data.routines, routine] };
}
export function checkRoutine(data: SeasonalData, id: string, date: string, today: string, checked: boolean): SeasonalData {
  dateSchema.parse(date);
  dateSchema.parse(today);
  const selected = data.routines.find(r => r.id === id);
  if (!selected || selected.plan?.draft || date < selected.start || date > selected.end || date > today) throw new Error('This day is outside the active schedule.');
  const days = new Set(selected.checked);
  if (checked) days.add(date);
  else days.delete(date);
  return { ...data, routines: data.routines.map(r => r.id === id ? { ...r, checked: [...days].sort() } : r) };
}
export async function changeRoutines(edit: (data: SeasonalData) => SeasonalData) {
  const write = () => restoreSeasonalRoutines(edit(readSeasonalRoutines()));
  if (navigator.locks) await navigator.locks.request(key, write);
  else write();
}
