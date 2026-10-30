import assert from "node:assert/strict";
import test from "node:test";
// @ts-ignore Node's built-in TypeScript runner requires the explicit extension.
import { assertSameOrigin, dateSchema, generateIntegrationToken, hashIntegrationToken, HealthError, healthStateSchema, integrationScopeAllows, integrationTokenIsActive, MAX_BODY_BYTES, mutateWithRetry, parseIntegrationBearer, readBoundedJson, readHealthState, resolveIntegrationIdentity, saveHealthState, summarizeDay, type HealthState } from "../lib/health.ts";

function freshState(): HealthState {
  return { schemaVersion: 1, profile: { name: "Test", calorieGoal: 2100, proteinGoal: 120, carbGoal: 250, fatGoal: 70, waterGoal: 2.5, activityGoal: 30, weightGoal: 150, unit: "lb" }, entries: [], habits: [] };
}
const food = { id: "meal-1", date: "2026-10-29", type: "food" as const, name: "Lunch", meal: "Lunch" as const, calories: 600, protein: 30, carbs: 70, fat: 20, createdAt: "2026-10-29T16:00:00Z" };

test("validates dates and rejects impossible dates", () => {
  assert.equal(dateSchema.parse("2024-02-29"), "2024-02-29");
  for (const date of ["2026-02-29", "2026-04-31", "2026-13-01", "29-10-2026"]) assert.equal(dateSchema.safeParse(date).success, false);
});

test("rejects invalid numeric values, duplicate IDs and incomplete typed entries", () => {
  const state = freshState();
  assert.equal(healthStateSchema.safeParse({ ...state, profile: { ...state.profile, calorieGoal: Infinity } }).success, false);
  assert.equal(healthStateSchema.safeParse({ ...state, profile: { ...state.profile, calorieGoal: -1 } }).success, false);
  for (const key of ["calorieGoal", "proteinGoal", "carbGoal", "fatGoal", "waterGoal", "activityGoal", "weightGoal"]) {
    assert.equal(healthStateSchema.safeParse({ ...state, profile: { ...state.profile, [key]: 0 } }).success, false);
  }
  assert.equal(healthStateSchema.safeParse({ ...state, entries: [food, food] }).success, false);
  assert.equal(healthStateSchema.safeParse({ ...state, entries: [{ ...food, calories: undefined }] }).success, false);
  assert.equal(healthStateSchema.safeParse({ ...state, entries: [{ id: "weight", type: "weight", name: "Weight", date: food.date, amount: 0, createdAt: food.createdAt }] }).success, false);
  assert.equal(healthStateSchema.safeParse({ ...state, injectedField: "unexpected" }).success, false);
});

test("summaries isolate dates and do not subtract exercise from food calories", () => {
  const state = freshState();
  state.entries = [food, { ...food, id: "other-day", date: "2026-10-28" }, { id: "exercise", type: "exercise", date: food.date, name: "Walk", duration: 30, calories: 150, createdAt: food.createdAt }, { id: "water", type: "water", date: food.date, name: "Water", amount: 0.5, createdAt: food.createdAt }, { id: "weight", type: "weight", date: "2026-10-28", name: "Weight", amount: 162, createdAt: food.createdAt }, { id: "future-weight", type: "weight", date: "2026-10-30", name: "Weight", amount: 160, createdAt: food.createdAt }];
  const day = summarizeDay(state, food.date);
  assert.deepEqual(day.calories, { consumed: 600, goal: 2100, remaining: 1500 });
  assert.equal(day.exercise.estimatedCalories, 150);
  assert.equal(day.water.consumed, 0.5);
  assert.equal(day.water.unit, "L");
  assert.equal(day.weight.latest, 162);
  assert.equal(day.entries.length, 3);
});

test("state writes reject absent or cross-site origins; native MCP may omit Origin", () => {
  assert.throws(() => assertSameOrigin(new Request("https://form.example/api/state")), { status: 403 });
  assert.throws(() => assertSameOrigin(new Request("https://form.example/api/state", { headers: { origin: "https://attacker.example" } })), { status: 403 });
  assert.throws(() => assertSameOrigin(new Request("https://form.example/api/state", { headers: { origin: "https://form.example", "sec-fetch-site": "cross-site" } })), { status: 403 });
  assert.doesNotThrow(() => assertSameOrigin(new Request("https://form.example/api/state", { headers: { origin: "https://form.example" } })));
  assert.doesNotThrow(() => assertSameOrigin(new Request("https://form.example/mcp"), false));
});

test("bounded JSON rejects oversized bodies even without Content-Length", async () => {
  const request = new Request("https://form.example/api/state", { method: "POST", body: JSON.stringify({ text: "a".repeat(MAX_BODY_BYTES) }) });
  await assert.rejects(readBoundedJson(request), { status: 413 });
  await assert.rejects(readBoundedJson(new Request("https://form.example/api/state", { method: "POST", body: "bad json" })), { status: 400 });
  assert.deepEqual(await readBoundedJson(new Request("https://form.example/api/state", { method: "POST", body: '{"ok":true}' })), { ok: true });
});

test("storage rejects missing identity before touching the database", async () => {
  await assert.rejects(readHealthState(""), { status: 401 });
  await assert.rejects(saveHealthState("", freshState(), 0), { status: 401 });
});

test("optimistic retry preserves an intervening journal update", async () => {
  const initial = freshState();
  let state = initial;
  let version = 1;
  let attempts = 0;
  const result = await mutateWithRetry(
    async () => ({ state, version }),
    async (candidate, expectedVersion) => {
      attempts++;
      if (attempts === 1) {
        state = { ...state, entries: [{ ...food, id: "concurrent" }] };
        version++;
        throw new HealthError("Conflict", 409);
      }
      assert.equal(expectedVersion, version);
      state = candidate;
      version++;
      return { state, version };
    },
    (candidate) => ({ ...candidate, entries: [...candidate.entries, food] }),
  );
  assert.equal(attempts, 2);
  assert.deepEqual(result.state?.entries.map((entry) => entry.id), ["concurrent", "meal-1"]);
  assert.equal(initial.entries.length, 0);
});

test("optimistic retries are bounded and do not initialize a journal", async () => {
  let attempts = 0;
  await assert.rejects(mutateWithRetry(async () => ({ state: freshState(), version: 1 }), async () => { attempts++; throw new HealthError("Conflict", 409); }, (state) => state), { status: 409 });
  assert.equal(attempts, 4);
  await assert.rejects(mutateWithRetry(async () => ({ state: null, version: 0 }), async () => { throw new Error("must not write"); }, (state) => state), { status: 409 });
});

test("integration credentials have 256-bit random material and deterministic one-way hashes", async () => {
  const first = generateIntegrationToken();
  const second = generateIntegrationToken();
  assert.match(first, /^form_[A-Za-z0-9_-]{43}$/);
  assert.notEqual(first, second);
  assert.equal(parseIntegrationBearer(`Bearer ${first}`), first);
  const hash = await hashIntegrationToken(first);
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.equal(hash, await hashIntegrationToken(first));
  assert.notEqual(hash, await hashIntegrationToken(second));
  assert.equal(hash.includes(first), false);
});

test("credential parsing fails closed and malformed tokens never reach storage", async () => {
  for (const header of [null, "", "Basic abc", "Bearer abc", "Bearer form_" + "a".repeat(42), "Bearer form_" + "a".repeat(44), "Bearer form_" + "a".repeat(43) + " extra", "Bearer " + "a".repeat(1_000)]) {
    assert.equal(parseIntegrationBearer(header), null);
    assert.equal(await resolveIntegrationIdentity(header), null);
  }
});

test("credentials expire exactly at their deadline and invalid expiry is rejected", () => {
  const expires = "2026-11-29T12:00:00.000Z";
  const deadline = Date.parse(expires);
  assert.equal(integrationTokenIsActive(expires, deadline - 1), true);
  assert.equal(integrationTokenIsActive(expires, deadline), false);
  assert.equal(integrationTokenIsActive(expires, deadline + 1), false);
  assert.equal(integrationTokenIsActive("not a date", deadline), false);
});

test("read-only credentials cannot mutate and unknown tools fail closed", () => {
  for (const name of ["get_summary", "list_entries", "get_goals"]) assert.equal(integrationScopeAllows("read", name), true);
  for (const name of ["log_food", "log_exercise", "log_weight", "log_water", "update_goals"]) {
    assert.equal(integrationScopeAllows("read", name), false);
    assert.equal(integrationScopeAllows("read_write", name), true);
  }
  assert.equal(integrationScopeAllows("read_write", "__proto__"), false);
  assert.equal(integrationScopeAllows("read_write", "delete_journal"), false);
});
