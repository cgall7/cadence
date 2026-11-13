// Local-only API and MCP verification. Credentials stay in memory and are never
// printed. The standard Sites development identity is reserved during this run.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const base = process.argv[2] || "http://127.0.0.1:5173";
const origin = new URL(base);
if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1") throw new Error("This test is restricted to a local loopback preview.");
const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const checks = [];
let cookie = "";
let wroteState = false;
let issuedToken = false;

function check(condition, label) {
  if (!condition) throw new Error(`Check failed: ${label}`);
  checks.push(label);
}

async function request(path, { method = "GET", body, signed = false, token, headers = {}, expectJson = true } = {}) {
  const response = await fetch(new URL(path, origin), {
    method,
    headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(signed ? { Cookie: cookie } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  if (!expectJson) return { status: response.status, data };
  try { data = await response.json(); }
  catch { throw new Error(`Expected a JSON response from ${path}.`); }
  return { status: response.status, data };
}

let rpcId = 0;
async function rpc(method, params, options = {}) {
  return request("/mcp", { method: "POST", body: { jsonrpc: "2.0", id: ++rpcId, method, params }, ...options });
}
const tool = (name, args, options) => rpc("tools/call", { name, arguments: args }, options);
function toolData(response) {
  try { return JSON.parse(response.data.result.content[0].text); }
  catch { throw new Error("MCP response did not contain valid text JSON."); }
}

const fixture = {
  schemaVersion: 1,
  profile: { name: "Local integration test", calorieGoal: 2100, proteinGoal: 130, carbGoal: 250, fatGoal: 70, waterGoal: 2.5, activityGoal: 45, weightGoal: 155, unit: "lb" },
  entries: [
    { id: "http-test-food", date: "2026-10-29", type: "food", name: "Test lunch", meal: "Lunch", calories: 500, protein: 30, carbs: 60, fat: 15, createdAt: "2026-10-29T12:00:00Z" },
    { id: "http-test-water", date: "2026-10-29", type: "water", name: "Water", amount: 0.25, createdAt: "2026-10-29T12:00:00Z" },
  ],
  habits: [],
};

try {
  check((await request("/api/state")).status === 401, "Anonymous journal reads require sign-in");
  check((await request("/api/state", { headers: { "oai-authenticated-user-id": "pretend-user", "oai-authenticated-user-email": "pretend@sites.test" } })).status === 401, "Local middleware strips spoofed identity headers");
  check((await tool("get_summary", { date: "2026-10-29" })).status === 401, "Anonymous MCP cannot read a journal");
  const initialized = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "local-test", version: "1" } });
  check(initialized.status === 200 && initialized.data.result.protocolVersion === "2025-06-18", "Streamable HTTP initializes with the Maple-compatible protocol");
  const listed = await rpc("tools/list", {});
  check(listed.status === 200 && listed.data.result.tools.length === 8, "MCP advertises all eight tools");

  const signIn = await fetch(new URL("/signin-with-chatgpt?return_to=/", origin), { redirect: "manual" });
  cookie = (signIn.headers.get("set-cookie") || "").split(";")[0];
  check(cookie.startsWith("__sites_local_auth="), "Documented local sign-in yields a development cookie");
  const original = await request("/api/state", { signed: true });
  check(original.status === 200 && original.data.state === null && original.data.version === 0, "Unused local identity has an empty journal");
  const initialIntegration = await request("/api/integration", { signed: true });
  check(initialIntegration.status === 200 && initialIntegration.data.configured === false, "Unused local identity has no integration credential");

  const saved = await request("/api/state", { method: "PUT", signed: true, headers: { Origin: origin.origin }, body: { state: fixture, version: 0 } });
  check(saved.status === 200 && saved.data.version === 1, "Authenticated journal write persists revision one");
  wroteState = true;
  const reloaded = await request("/api/state", { signed: true });
  check(reloaded.status === 200 && reloaded.data.state.entries.length === 2, "Journal reload returns persisted records");
  check((await request("/api/state", { method: "PUT", signed: true, headers: { Origin: origin.origin }, body: { state: fixture, version: 0 } })).status === 409, "Stale writes are rejected with conflict");
  check((await request("/api/state", { method: "PUT", signed: true, headers: { Origin: origin.origin }, body: { state: { ...fixture, profile: { ...fixture.profile, calorieGoal: 0 } }, version: 1 } })).status === 400, "Invalid targets are rejected");
  check((await request("/api/state", { method: "PUT", signed: true, headers: { Origin: "https://untrusted.example" }, body: { state: fixture, version: 1 }, expectJson: false })).status === 403, "Cross-origin writes are rejected");

  const nativeSummary = await tool("get_summary", { date: "2026-10-29" }, { signed: true });
  const summary = toolData(nativeSummary);
  check(nativeSummary.status === 200 && summary.calories.consumed === 500 && summary.water.consumed === 0.25, "Native MCP summaries match stored food and liters of water");

  const readConnection = await request("/api/integration", { method: "POST", signed: true, headers: { Origin: origin.origin }, body: { scope: "read" } });
  check(readConnection.status === 201 && typeof readConnection.data.token === "string", "Read-only integration credential is issued once");
  issuedToken = true;
  const readToken = readConnection.data.token;
  const status = await request("/api/integration", { signed: true });
  check(status.data.configured === true && status.data.scope === "read" && !Object.hasOwn(status.data, "token") && !Object.hasOwn(status.data, "tokenHash"), "Integration status never reveals credential material");
  const expiryDays = (Date.parse(status.data.expiresAt) - Date.now()) / 86_400_000;
  check(expiryDays > 29.9 && expiryDays <= 30, "Credentials expire after thirty days");
  const tokenSummary = await tool("get_summary", { date: "2026-10-29" }, { token: readToken });
  check(tokenSummary.status === 200 && toolData(tokenSummary).calories.consumed === 500, "Cadence credential identifies the correct journal without a browser cookie");
  const deniedWrite = await tool("log_water", { date: "2026-10-29", amount: 0.25 }, { token: readToken });
  check(deniedWrite.status === 200 && deniedWrite.data.result.isError === true, "Read-only credentials cannot log water");

  const writeConnection = await request("/api/integration", { method: "POST", signed: true, headers: { Origin: origin.origin }, body: { scope: "read_write" } });
  check(writeConnection.status === 201, "Read/write credential can replace an existing credential");
  const writeToken = writeConnection.data.token;
  check((await tool("get_goals", {}, { token: readToken })).status === 401, "Rotation immediately invalidates the former credential");
  const foodArgs = { date: "2026-10-29", name: "Test snack", meal: "Snacks", calories: 100, request_id: "http-integration-retry" };
  const logged = await tool("log_food", foodArgs, { token: writeToken });
  check(logged.status === 200 && !logged.data.result.isError, "Read/write credential logs food");
  const retried = await tool("log_food", foodArgs, { token: writeToken });
  check(retried.status === 200 && !retried.data.result.isError, "Identical request IDs can be retried safely");
  const logList = await tool("list_entries", { date: "2026-10-29", type: "food" }, { token: writeToken });
  check(toolData(logList).entries.length === 2, "Idempotent retry does not duplicate a food entry");
  const collision = await tool("log_food", { ...foodArgs, calories: 101 }, { token: writeToken });
  check(collision.data.result.isError === true, "Reusing a request ID for different data is rejected");
  const revoked = await request("/api/integration", { method: "DELETE", signed: true, headers: { Origin: origin.origin } });
  check(revoked.status === 200 && revoked.data.configured === false, "Integration credential can be revoked");
  issuedToken = false;
  check((await tool("get_goals", {}, { token: writeToken })).status === 401, "Revoked credentials cannot read a journal");
} finally {
  if (issuedToken) {
    await request("/api/integration", { method: "DELETE", signed: true, headers: { Origin: origin.origin } }).catch(() => {});
  }
  if (wroteState) {
    // The test proved this local identity was empty before writing. Remove only
    // its temporary rows using Wrangler's explicitly local database connection.
    for (const table of ["mcp_tokens", "health_state"]) {
      const cleanup = spawnSync(process.execPath, ["--import", "./scripts/sites-env.mjs", "./node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB", "--local", "--config", "dist/server/wrangler.json", "--persist-to", ".wrangler/state", "--command", `DELETE FROM ${table} WHERE user_id = 'local_seedy'`], { cwd: projectRoot, encoding: "utf8" });
      if (cleanup.status !== 0) throw new Error(`Local test cleanup failed for ${table}; inspect Wrangler locally.`);
    }
    check((await request("/api/state", { signed: true })).data.state === null, "Temporary local test rows were removed");
  }
}

console.log(JSON.stringify({ passed: checks.length, checks, credentialsPrinted: false, productionAccess: false }, null, 2));
