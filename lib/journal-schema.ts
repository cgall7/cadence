import { z } from "zod";
import type { HealthState } from "./form-data";
// @ts-ignore Explicit extensions also support Node's built-in TypeScript test runner.
import { isCalendarDate, weightLimit } from "./form-data.ts";

export const MAX_JOURNAL_BYTES = 20 * 1024 * 1024;
export const MAX_JOURNAL_ENTRIES = 20_000;

const number = (maximum: number) => z.number().finite().min(0).max(maximum);
const journalDate = z.string().refine(isCalendarDate, "Use a valid calendar date.");
// A consistent physical ceiling means changing units never invalidates a record.
// The tiny tolerance only accommodates floating-point conversion at the boundary.
const maximumWeight = (unit: "lb" | "kg") => weightLimit(unit) * (1 + 4 * Number.EPSILON);
const profile = z.object({
  name: z.string().trim().min(1).max(80),
  calorieGoal: number(20_000).min(1),
  proteinGoal: number(2_000).min(1),
  carbGoal: number(3_000).min(1),
  fatGoal: number(2_000).min(1),
  waterGoal: number(20).min(0.1),
  activityGoal: number(1_440).min(1),
  weightGoal: number(maximumWeight("lb")).gt(0),
  unit: z.enum(["lb", "kg"]),
}).strict();
const entry = z.object({
  id: z.string().min(1).max(100),
  date: journalDate,
  type: z.enum(["food", "exercise", "weight", "water"]),
  name: z.string().trim().min(1).max(160),
  meal: z.enum(["Breakfast", "Lunch", "Dinner", "Snacks"]).optional(),
  calories: number(20_000).optional(),
  protein: number(2_000).optional(),
  carbs: number(3_000).optional(),
  fat: number(2_000).optional(),
  amount: number(maximumWeight("lb")).optional(),
  duration: number(1_440).optional(),
  createdAt: z.string().max(80).datetime({ offset: true }),
}).strict().superRefine((value, context) => {
  const required = value.type === "food" ? ["calories", "meal"] : value.type === "exercise" ? ["duration"] : ["amount"];
  for (const key of required) {
    if (value[key as keyof typeof value] === undefined) context.addIssue({ code: "custom", path: [key], message: `${key} is required.` });
  }
  if ((value.type === "weight" || value.type === "water") && (value.amount ?? 0) <= 0) {
    context.addIssue({ code: "custom", path: ["amount"], message: "Amount must be positive." });
  }
  if (value.type === "water" && (value.amount ?? 0) > 20) {
    context.addIssue({ code: "custom", path: ["amount"], message: "Water is measured in liters, up to 20 per entry." });
  }
});

export const journalStateSchema = z.object({
  schemaVersion: z.literal(1),
  profile,
  entries: z.array(entry).max(MAX_JOURNAL_ENTRIES),
  habits: z.array(z.object({
    id: z.string().min(1).max(100),
    title: z.string().trim().min(1).max(120),
    dates: z.array(journalDate).max(36_500),
  }).strict()).max(30),
}).strict().superRefine((value, context) => {
  const limit = maximumWeight(value.profile.unit);
  if (value.profile.weightGoal > limit) {
    context.addIssue({ code: "custom", path: ["profile", "weightGoal"], message: "The weight goal is above the supported range for this unit." });
  }
  value.entries.forEach((entry, index) => {
    if (entry.type === "weight" && (entry.amount ?? 0) > limit) context.addIssue({ code: "custom", path: ["entries", index, "amount"], message: "Weight is above the supported range for this unit." });
  });
  if (new Set(value.entries.map((item) => item.id)).size !== value.entries.length) {
    context.addIssue({ code: "custom", path: ["entries"], message: "Entry IDs must be unique." });
  }
  if (new Set(value.habits.map((item) => item.id)).size !== value.habits.length) {
    context.addIssue({ code: "custom", path: ["habits"], message: "Habit IDs must be unique." });
  }
  value.habits.forEach((habit, index) => {
    if (new Set(habit.dates).size !== habit.dates.length) context.addIssue({ code: "custom", path: ["habits", index, "dates"], message: "Habit dates must be unique." });
  });
});

export class JournalValidationError extends Error {
  constructor(message = "The journal contains invalid records and has not been loaded.") {
    super(message);
    this.name = "JournalValidationError";
  }
}

/** Parse a complete, bounded journal before it can replace local records. */
export function parseJournalState(candidate: unknown): HealthState {
  let serialized: string | undefined;
  try { serialized = JSON.stringify(candidate); }
  catch { throw new JournalValidationError("The journal is not a valid JSON document."); }
  if (!serialized) throw new JournalValidationError();
  if (new TextEncoder().encode(serialized).byteLength > MAX_JOURNAL_BYTES) {
    throw new JournalValidationError("The journal is larger than Cadence's 20 MB import limit.");
  }
  const result = journalStateSchema.safeParse(candidate);
  if (!result.success) throw new JournalValidationError();
  return result.data;
}
