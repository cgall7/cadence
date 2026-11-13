import { z } from "zod";

export const MAX_BODY_BYTES = 262_144;
const boundedNumber = (max: number) => z.number().finite().min(0).max(max);
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((date) => {
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}, "Use a valid date in YYYY-MM-DD format.");
export const profileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  calorieGoal: boundedNumber(20_000).min(1),
  proteinGoal: boundedNumber(2_000).min(1),
  carbGoal: boundedNumber(3_000).min(1),
  fatGoal: boundedNumber(2_000).min(1),
  waterGoal: boundedNumber(20).min(0.1),
  activityGoal: boundedNumber(1_440).min(1),
  weightGoal: boundedNumber(2_000).min(1),
  unit: z.enum(["lb", "kg"]),
}).strict();

export const entrySchema = z.object({
  id: z.string().min(1).max(100),
  date: dateSchema,
  type: z.enum(["food", "exercise", "weight", "water"]),
  name: z.string().trim().min(1).max(160),
  meal: z.enum(["Breakfast", "Lunch", "Dinner", "Snacks"]).optional(),
  calories: boundedNumber(20_000).optional(),
  protein: boundedNumber(2_000).optional(),
  carbs: boundedNumber(3_000).optional(),
  fat: boundedNumber(2_000).optional(),
  amount: boundedNumber(20_000).optional(),
  duration: boundedNumber(1_440).optional(),
  createdAt: z.string().datetime({ offset: true }),
}).strict().superRefine((entry, context) => {
  const required = entry.type === "food" ? ["calories", "meal"] : entry.type === "exercise" ? ["duration"] : ["amount"];
  for (const key of required) {
    if (entry[key as keyof typeof entry] === undefined) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: `${key} is required for ${entry.type}.` });
    }
  }
  if ((entry.type === "weight" || entry.type === "water") && (entry.amount ?? 0) <= 0) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["amount"], message: "Amount must be greater than zero." });
  }
  if (entry.type === "weight" && (entry.amount ?? 0) > 2_000) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["amount"], message: "Weight is outside the supported range." });
  }
  if (entry.type === "water" && (entry.amount ?? 0) > 20) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["amount"], message: "Water is measured in liters, up to 20 per entry." });
  }
});

export const healthStateSchema = z.object({
  schemaVersion: z.literal(1),
  profile: profileSchema,
  entries: z.array(entrySchema).max(2_000),
  habits: z.array(z.object({
    id: z.string().min(1).max(100),
    title: z.string().trim().min(1).max(120),
    dates: z.array(dateSchema).max(2_000),
  }).strict()).max(30),
}).strict().superRefine((state, context) => {
  if (new Set(state.entries.map((entry) => entry.id)).size !== state.entries.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["entries"], message: "Entry IDs must be unique." });
  }
  if (new Set(state.habits.map((habit) => habit.id)).size !== state.habits.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["habits"], message: "Habit IDs must be unique." });
  }
  if (new TextEncoder().encode(JSON.stringify(state)).length > MAX_BODY_BYTES - 128) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Your journal is full. Export older records before continuing." });
  }
});

export type HealthState = z.infer<typeof healthStateSchema>;
export type HealthEntry = z.infer<typeof entrySchema>;
export type HealthSnapshot = { state: HealthState | null; version: number };

export class HealthError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.name = "HealthError"; this.status = status; }
}

export async function readBoundedJson(request: Request, maxBytes = MAX_BODY_BYTES): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > maxBytes) throw new HealthError("Request is too large.", 413);
  if (!request.body) throw new HealthError("A JSON request body is required.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      length += result.value.length;
      if (length > maxBytes) {
        await reader.cancel();
        throw new HealthError("Request is too large.", 413);
      }
      chunks.push(result.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
  catch { throw new HealthError("The request must contain valid JSON."); }
}

export function assertSameOrigin(request: Request, required = true) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" || (required && !origin)) {
    throw new HealthError("This action must come from the Cadence app.", 403);
  }
  if (origin && origin !== new URL(request.url).origin) throw new HealthError("Origin is not allowed.", 403);
}

// Lazy imports keep pure validation independent of the Cloudflare runtime.
export async function readHealthState(userId: string): Promise<HealthSnapshot> {
  if (!userId) throw new HealthError("Sign in to access your journal.", 401);
  const [{ getDb }, { healthState }, { eq }] = await Promise.all([
    import("../db/index"), import("../db/schema"), import("drizzle-orm"),
  ]);
  const row = await getDb().select().from(healthState).where(eq(healthState.userId, userId)).get();
  if (!row) return { state: null, version: 0 };
  return { state: healthStateSchema.parse(JSON.parse(row.stateJson)), version: row.version };
}

export async function saveHealthState(userId: string, candidate: unknown, expectedVersion: number): Promise<HealthSnapshot> {
  if (!userId) throw new HealthError("Sign in to access your journal.", 401);
  const state = healthStateSchema.parse(candidate);
  const version = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER - 1).parse(expectedVersion);
  const [{ getDb }, { healthState }, { eq, and }] = await Promise.all([
    import("../db/index"), import("../db/schema"), import("drizzle-orm"),
  ]);
  const db = getDb();
  const values = { stateJson: JSON.stringify(state), version: version + 1, updatedAt: new Date().toISOString() };
  const rows = version === 0
    ? await db.insert(healthState).values({ userId, ...values }).onConflictDoNothing().returning({ version: healthState.version })
    : await db.update(healthState).set(values).where(and(eq(healthState.userId, userId), eq(healthState.version, version))).returning({ version: healthState.version });
  if (!rows.length) throw new HealthError("Your journal changed on another device. Reload it before saving again.", 409);
  return { state, version: rows[0].version };
}

export async function mutateWithRetry(
  read: () => Promise<HealthSnapshot>,
  write: (state: HealthState, version: number) => Promise<HealthSnapshot>,
  transform: (state: HealthState) => HealthState,
): Promise<HealthSnapshot> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const snapshot = await read();
    if (!snapshot.state) throw new HealthError("Open Cadence and start your personal journal before logging through MCP.", 409);
    const updated = healthStateSchema.parse(transform(structuredClone(snapshot.state)));
    try { return await write(updated, snapshot.version); }
    catch (error) {
      if (!(error instanceof HealthError) || error.status !== 409 || attempt === 3) throw error;
    }
  }
  throw new HealthError("Journal is busy. Please try again.", 409);
}

export function mutateHealthState(userId: string, transform: (state: HealthState) => HealthState) {
  return mutateWithRetry(() => readHealthState(userId), (state, version) => saveHealthState(userId, state, version), transform);
}

export function summarizeDay(state: HealthState, date: string) {
  dateSchema.parse(date);
  const entries = state.entries.filter((entry) => entry.date === date);
  const food = entries.filter((entry) => entry.type === "food");
  const exercise = entries.filter((entry) => entry.type === "exercise");
  const sum = (rows: HealthEntry[], key: "calories" | "protein" | "carbs" | "fat" | "duration" | "amount") => Math.round(rows.reduce((total, row) => total + (row[key] ?? 0), 0) * 100) / 100;
  const consumed = sum(food, "calories");
  return {
    date,
    calories: { consumed, goal: state.profile.calorieGoal, remaining: state.profile.calorieGoal - consumed },
    macros: { protein: sum(food, "protein"), carbs: sum(food, "carbs"), fat: sum(food, "fat"), unit: "g" },
    water: { consumed: sum(entries.filter((entry) => entry.type === "water"), "amount"), goal: state.profile.waterGoal, unit: "L" },
    exercise: { minutes: sum(exercise, "duration"), goal: state.profile.activityGoal, estimatedCalories: sum(exercise, "calories") },
    weight: { latest: [...state.entries].filter((entry) => entry.type === "weight" && entry.date <= date).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))[0]?.amount ?? null, goal: state.profile.weightGoal, unit: state.profile.unit },
    habits: state.habits.map((habit) => ({ title: habit.title, complete: habit.dates.includes(date) })),
    entries,
  };
}

export function publicError(error: unknown) {
  if (error instanceof HealthError) return { error: error.message, status: error.status };
  if (error instanceof z.ZodError) return { error: "Some journal fields are invalid.", details: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })).slice(0, 8), status: 400 };
  return { error: "Your journal could not be saved or loaded. Please try again.", status: 503 };
}

export type IntegrationScope = "read" | "read_write";
export const INTEGRATION_TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1_000;
const integrationTokenPattern = /^form_[A-Za-z0-9_-]{43}$/;

export function generateIntegrationToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const encoded = btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  return `form_${encoded}`;
}

export async function hashIntegrationToken(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function parseIntegrationBearer(authorization: string | null): string | null {
  if (!authorization || authorization.length > 256) return null;
  const match = /^Bearer (\S+)$/i.exec(authorization);
  return match && integrationTokenPattern.test(match[1]) ? match[1] : null;
}

export function integrationTokenIsActive(expiresAt: string, now = Date.now()) {
  const expiry = Date.parse(expiresAt);
  return Number.isFinite(expiry) && Number.isFinite(now) && expiry > now;
}

export function integrationScopeAllows(scope: IntegrationScope, tool: string) {
  if (["get_summary", "list_entries", "get_goals"].includes(tool)) return true;
  return scope === "read_write" && ["log_food", "log_exercise", "log_weight", "log_water", "update_goals"].includes(tool);
}

export async function getIntegrationStatus(userId: string) {
  if (!userId) throw new HealthError("Sign in to manage your integration.", 401);
  const [{ getDb }, { mcpTokens }, { eq }] = await Promise.all([
    import("../db/index"), import("../db/schema"), import("drizzle-orm"),
  ]);
  const row = await getDb().select({ expiresAt: mcpTokens.expiresAt, scope: mcpTokens.scope }).from(mcpTokens).where(eq(mcpTokens.userId, userId)).get();
  return { configured: !!row && integrationTokenIsActive(row.expiresAt), expiresAt: row?.expiresAt ?? null, scope: row?.scope ?? null };
}

export async function createIntegrationToken(userId: string, requestedScope: unknown) {
  if (!userId) throw new HealthError("Sign in to manage your integration.", 401);
  const scope = z.enum(["read", "read_write"]).parse(requestedScope);
  const token = generateIntegrationToken();
  const tokenHash = await hashIntegrationToken(token);
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + INTEGRATION_TOKEN_LIFETIME_MS).toISOString();
  const [{ getDb }, { mcpTokens }] = await Promise.all([import("../db/index"), import("../db/schema")]);
  const values = { userId, tokenHash, scope, expiresAt, createdAt };
  await getDb().insert(mcpTokens).values(values).onConflictDoUpdate({ target: mcpTokens.userId, set: { tokenHash, scope, expiresAt, createdAt } });
  // The plaintext exists only in this response. It is never persisted or logged.
  return { token, configured: true, expiresAt, scope };
}

export async function revokeIntegrationToken(userId: string) {
  if (!userId) throw new HealthError("Sign in to manage your integration.", 401);
  const [{ getDb }, { mcpTokens }, { eq }] = await Promise.all([
    import("../db/index"), import("../db/schema"), import("drizzle-orm"),
  ]);
  await getDb().delete(mcpTokens).where(eq(mcpTokens.userId, userId));
  return { configured: false, expiresAt: null, scope: null };
}

export async function resolveIntegrationIdentity(authorization: string | null): Promise<{ userId: string; scope: IntegrationScope } | null> {
  const token = parseIntegrationBearer(authorization);
  if (!token) return null;
  const tokenHash = await hashIntegrationToken(token);
  const [{ getDb }, { mcpTokens }, { eq }] = await Promise.all([
    import("../db/index"), import("../db/schema"), import("drizzle-orm"),
  ]);
  const row = await getDb().select({ userId: mcpTokens.userId, scope: mcpTokens.scope, expiresAt: mcpTokens.expiresAt }).from(mcpTokens).where(eq(mcpTokens.tokenHash, tokenHash)).get();
  if (!row || !integrationTokenIsActive(row.expiresAt) || (row.scope !== "read" && row.scope !== "read_write")) return null;
  return { userId: row.userId, scope: row.scope };
}
