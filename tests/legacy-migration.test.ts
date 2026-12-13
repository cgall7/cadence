import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as zod from "zod";
import * as orm from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "../db/schema.ts";

const origin = "https://form.example";
const routeSource = await readFile(new URL("../app/api/legacy/route.ts", import.meta.url), "utf8");
const healthSource = await readFile(new URL("../lib/health.ts", import.meta.url), "utf8");
const panelSource = await readFile(new URL("../app/privacy-panel.tsx", import.meta.url), "utf8");

// Match the PWA tests' loader: execute current production source with a closed
// import map. No Cloudflare environment, network service, or real account loads.
function evaluate<T = Record<string, unknown>>(source: string, imports: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const exports: Record<string, unknown> = {};
  const context = vm.createContext({
    exports,
    require(name: string) {
      if (!Object.hasOwn(imports, name)) throw new Error(`Unexpected test import: ${name}`);
      return imports[name];
    },
    Request, Response, Headers, URL, TextEncoder, TextDecoder, AbortController,
    crypto, Error, Promise, setTimeout, clearTimeout, ...globals,
  });
  const code = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  vm.runInContext(code, context);
  return exports as T;
}

function journal(name = "Synthetic owner") {
  return {
    schemaVersion: 1,
    profile: { name, calorieGoal: 2100, proteinGoal: 120, carbGoal: 250, fatGoal: 70, waterGoal: 2.5, activityGoal: 30, weightGoal: 150, unit: "lb" },
    entries: [{ id: "synthetic-water", date: "2026-10-30", type: "water", name: "Water", amount: 0.25, createdAt: "2026-10-30T12:00:00Z" }],
    habits: [],
  };
}

function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`
    CREATE TABLE health_state (user_id TEXT PRIMARY KEY, state_json TEXT NOT NULL, version INTEGER NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE mcp_tokens (user_id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, scope TEXT NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
  `);
  for (const userId of ["owner", "other"]) {
    sqlite.prepare("INSERT INTO health_state VALUES (?, ?, 5, ?)").run(userId, JSON.stringify(journal(userId)), "2026-10-30T12:00:00Z");
    sqlite.prepare("INSERT INTO mcp_tokens VALUES (?, ?, ?, ?, ?)").run(userId, `synthetic-hash-${userId}`, "read", "2026-11-30T00:00:00Z", "2026-10-30T00:00:00Z");
  }
  let identity: { userId: string; email: string } | null = { userId: "owner", email: "synthetic@example.test" };
  let failTokenDelete = false;
  let batchCount = 0;
  let dbAccesses = 0;
  const queries: Array<{ sql: string; args: SQLInputValue[] }> = [];

  function prepare(sql: string, args: SQLInputValue[] = []) {
    function execute() {
      queries.push({ sql, args });
      if (failTokenDelete && /^delete from "mcp_tokens"/i.test(sql)) throw new Error("Synthetic token delete failure");
      return { success: true, results: sqlite.prepare(sql).all(...args), meta: {} };
    }
    return {
      bind: (...values: SQLInputValue[]) => prepare(sql, values),
      execute,
      all: async () => execute(),
      raw: async () => execute().results.map(row => Object.values(row)),
      run: async () => execute(),
    };
  }
  const client = {
    prepare,
    async batch(statements: Array<ReturnType<typeof prepare>>) {
      batchCount++;
      sqlite.exec("BEGIN");
      try {
        const results = statements.map(statement => statement.execute());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
  // Only the transport is mocked. Real Drizzle compiles and executes the
  // route's WHERE/version/NOT EXISTS conditions against synthetic SQLite rows.
  const db = drizzle(client as unknown as D1Database, { schema });
  const dbModule = { getDb: () => { dbAccesses++; return db; } };
  const health = evaluate(healthSource, {
    zod, "../db/index": dbModule, "../db/schema": schema, "drizzle-orm": orm,
  });
  const route = evaluate<{ POST(request: Request): Promise<Response>; GET(): Promise<Response> }>(routeSource, {
    zod, "../../chatgpt-auth": { getChatGPTUser: async () => identity },
    "../../../lib/health": health, "../../../db/index": dbModule,
    "../../../db/schema": schema, "drizzle-orm": orm,
  });
  return {
    route, queries,
    get batches() { return batchCount; },
    get accesses() { return dbAccesses; },
    set authenticated(value: boolean) { identity = value ? { userId: "owner", email: "synthetic@example.test" } : null; },
    failRevocation() { failTokenDelete = true; },
    removeJournal(userId: string) { sqlite.prepare("DELETE FROM health_state WHERE user_id = ?").run(userId); },
    row(table: "health_state" | "mcp_tokens", userId: string) { return sqlite.prepare(`SELECT * FROM ${table} WHERE user_id = ?`).get(userId); },
    close() { sqlite.close(); },
    async post(body: unknown, headers: Record<string, string> = { origin }) {
      const request = new Request(`${origin}/api/legacy`, {
        method: "POST", headers: { "content-type": "application/json", ...headers },
        body: typeof body === "string" ? body : JSON.stringify(body),
      });
      const response: Response = await route.POST(request);
      return { response, body: await response.json() as { error: string; deleted?: boolean } };
    },
  };
}

test("legacy import and deletion require authenticated identity before database access", async t => {
  const f = fixture(); t.after(() => f.close()); f.authenticated = false;
  for (const input of [{ action: "read" }, { action: "delete", expectedVersion: 5, confirmation: "DELETE SERVER COPY" }]) {
    const { response, body } = await f.post(input, { origin, "oai-authenticated-user-id": "other" });
    assert.equal(response.status, 401);
    assert.match(body.error, /Sign in/);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
  }
  assert.equal(f.accesses, 0);
  assert.equal(f.queries.length, 0);
});

test("legacy actions reject missing, foreign, and cross-site origins before reading or deleting", async t => {
  const f = fixture(); t.after(() => f.close());
  const invalidOrigins: Array<Record<string, string>> = [{}, { origin: "https://unrelated.example" }, { origin, "sec-fetch-site": "cross-site" }];
  for (const headers of invalidOrigins) {
    for (const input of [{ action: "read" }, { action: "delete", expectedVersion: 5, confirmation: "DELETE SERVER COPY" }]) {
      assert.equal((await f.post(input, headers)).response.status, 403);
    }
  }
  assert.equal(f.accesses, 0);
  assert.ok(f.row("health_state", "owner"));
  assert.ok(f.row("mcp_tokens", "owner"));
});

test("explicit read returns only the authenticated owner's snapshot without mutation", async t => {
  const f = fixture(); t.after(() => f.close());
  const { response, body } = await f.post({ action: "read" });
  assert.equal(response.status, 200);
  assert.deepEqual(body, { state: journal("owner"), version: 5 });
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("pragma"), "no-cache");
  assert.equal(f.queries.length, 1);
  assert.match(f.queries[0].sql, /^select /i);
  assert.deepEqual(f.queries[0].args, ["owner"]);
  assert.equal(f.batches, 0);
  assert.ok(f.row("mcp_tokens", "owner"));
  assert.ok(f.row("health_state", "other"));
});

test("explicit read reports an absent hosted journal without creating one", async t => {
  const f = fixture(); t.after(() => f.close()); f.removeJournal("owner");
  const { response, body } = await f.post({ action: "read" });
  assert.equal(response.status, 200);
  assert.deepEqual(body, { state: null, version: 0 });
  assert.equal(f.row("health_state", "owner"), undefined);
  assert.ok(f.row("mcp_tokens", "owner"));
  assert.equal(f.batches, 0);
});

test("stale deletion revision retains both the newer journal and its token", async t => {
  const f = fixture(); t.after(() => f.close());
  const { response, body } = await f.post({ action: "delete", expectedVersion: 4, confirmation: "DELETE SERVER COPY" });
  assert.equal(response.status, 409);
  assert.match(body.error, /changed or was already removed/);
  assert.equal(f.row("health_state", "owner")?.version, 5);
  assert.ok(f.row("mcp_tokens", "owner"), "NOT EXISTS must block revocation while the owner's journal remains");
  assert.ok(f.row("health_state", "other"));
  assert.ok(f.row("mcp_tokens", "other"));
  assert.equal(f.batches, 1);
  assert.equal(f.queries.length, 2);
});

test("confirmed matching revision deletes only this owner's journal and token in one batch", async t => {
  const f = fixture(); t.after(() => f.close());
  const otherState = f.row("health_state", "other");
  const otherToken = f.row("mcp_tokens", "other");
  const { response, body } = await f.post({ action: "delete", expectedVersion: 5, confirmation: "DELETE SERVER COPY" });
  assert.equal(response.status, 200);
  assert.deepEqual(body, { deleted: true, remoteAccess: false });
  assert.equal(f.row("health_state", "owner"), undefined);
  assert.equal(f.row("mcp_tokens", "owner"), undefined);
  assert.deepEqual(f.row("health_state", "other"), otherState);
  assert.deepEqual(f.row("mcp_tokens", "other"), otherToken);
  assert.equal(f.batches, 1);
  assert.equal(f.queries.length, 2);
});

test("an already absent journal reports conflict and may only clean its own orphan token", async t => {
  const f = fixture(); t.after(() => f.close()); f.removeJournal("owner");
  const { response } = await f.post({ action: "delete", expectedVersion: 5, confirmation: "DELETE SERVER COPY" });
  assert.equal(response.status, 409);
  assert.equal(f.row("health_state", "owner"), undefined);
  assert.equal(f.row("mcp_tokens", "owner"), undefined);
  assert.ok(f.row("health_state", "other"));
  assert.ok(f.row("mcp_tokens", "other"));
});

test("token deletion failure rolls back the journal deletion and returns no false success", async t => {
  const f = fixture(); t.after(() => f.close()); f.failRevocation();
  const { response, body } = await f.post({ action: "delete", expectedVersion: 5, confirmation: "DELETE SERVER COPY" });
  assert.equal(response.status, 503);
  assert.equal(body.deleted, undefined);
  assert.equal(f.row("health_state", "owner")?.version, 5);
  assert.ok(f.row("mcp_tokens", "owner"));
  assert.ok(f.row("mcp_tokens", "other"));
  assert.equal(f.batches, 1);
});

test("malformed actions, revision numbers, identity overrides, and confirmation phrases cannot access storage", async t => {
  const f = fixture(); t.after(() => f.close());
  const invalid = [
    "{", {}, { action: "write" }, { action: "read", userId: "other" },
    { action: "delete", expectedVersion: 5 },
    { action: "delete", expectedVersion: 5, confirmation: "delete server copy" },
    { action: "delete", expectedVersion: 5, confirmation: "DELETE SERVER COPY", userId: "other" },
    ...[0, -1, 1.5, "5", Number.MAX_SAFE_INTEGER].map(expectedVersion => ({ action: "delete", expectedVersion, confirmation: "DELETE SERVER COPY" })),
  ];
  for (const input of invalid) assert.equal((await f.post(input)).response.status, 400, JSON.stringify(input));
  assert.equal((await f.post("x".repeat(1_025))).response.status, 413);
  assert.equal(f.accesses, 0);
  assert.equal(f.queries.length, 0);
  assert.ok(f.row("health_state", "owner"));
  assert.ok(f.row("mcp_tokens", "owner"));
});

test("legacy GET cannot automatically retrieve a journal", async t => {
  const f = fixture(); t.after(() => f.close());
  const response: Response = await f.route.GET();
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "POST");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(f.accesses, 0);
});

function timeoutFixture(fetch: (url: string, init: RequestInit) => Promise<unknown>) {
  const start = panelSource.indexOf("class LegacyRequestTimeoutError");
  const end = panelSource.indexOf("export function PrivacyPanel");
  assert.ok(start >= 0 && end > start, "Load the current request helper from the privacy panel");
  let fire: (() => void) | undefined;
  let cleared = false;
  const api = evaluate<{
    requestLegacy(input: { action: string; expectedVersion?: number; confirmation?: string }): Promise<{ json: { version: number } }>;
  }>(panelSource.slice(start, end) + "\nexports.requestLegacy=requestLegacy;", {}, {
    fetch,
    setTimeout(callback: () => void, delay: number) { assert.equal(delay, 20_000); fire = callback; return 1; },
    clearTimeout(id: number) { assert.equal(id, 1); cleared = true; },
  });
  return { request: api.requestLegacy, expire() { assert.ok(fire); fire(); }, get cleared() { return cleared; } };
}

test("legacy client deadline clears after a successful JSON response", async () => {
  const f = timeoutFixture(async () => ({ ok: true, json: async () => ({ state: null, version: 0 }) }));
  const result = await f.request({ action: "read" });
  assert.equal(result.json.version, 0);
  assert.equal(f.cleared, true);
});

test("legacy client aborts a stalled request with a visible timeout error", async () => {
  let signal: AbortSignal | undefined;
  const f = timeoutFixture(async (_url, init) => { signal = init.signal ?? undefined; return new Promise(() => {}); });
  const request = f.request({ action: "read" });
  f.expire();
  await assert.rejects(request, (error: unknown) => error instanceof Error && error.name === "LegacyRequestTimeoutError" && error.message.includes("took too long"));
  assert.equal(signal?.aborted, true);
  assert.equal(f.cleared, true);
});

test("legacy client deadline includes stalled JSON parsing and deletion has an uncertain outcome", async () => {
  let parsing = false;
  const f = timeoutFixture(async () => ({ ok: true, json: () => { parsing = true; return new Promise(() => {}); } }));
  const request = f.request({ action: "delete", expectedVersion: 5, confirmation: "DELETE SERVER COPY" });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(parsing, true);
  f.expire();
  await assert.rejects(request, (error: unknown) => error instanceof Error && error.name === "LegacyRequestTimeoutError" && error.message.includes("could not confirm") && error.message.includes("Recheck"));
  assert.equal(f.cleared, true);
});
