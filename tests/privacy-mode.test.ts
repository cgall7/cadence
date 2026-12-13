import assert from "node:assert/strict";
import test from "node:test";
import { POST as mcp } from "../app/mcp/route.ts";
import { GET as oldStateRead, PUT as oldStateWrite } from "../app/api/state/route.ts";
import { GET as integrationStatus, POST as issueCredential } from "../app/api/integration/route.ts";

type RpcReply = {
  result: {
    tools: Array<{ name: string; annotations: { readOnlyHint: boolean } }>;
    content: Array<{ text: string }>;
    isError: boolean;
    protocolVersion: string;
    serverInfo: { version: string };
    supportedVersions: string[];
  };
  error: { code: number };
};
const origin = "https://form.example";
const headers = { "content-type": "application/json" };
async function rpc(method: string, params?: Record<string, unknown>, extraHeaders = {}) {
  const response = await mcp(new Request(`${origin}/mcp`, {
    method: "POST", headers: { ...headers, ...extraHeaders },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, ...(params ? { params } : {}) }),
  }));
  return { response, body: await response.json() as RpcReply };
}

test("legacy state reads and writes are closed without touching a database", async () => {
  for (const operation of [oldStateRead, oldStateWrite]) {
    const response = await operation();
    assert.equal(response.status, 410);
    const body = await response.json() as { remoteAccess: boolean; code: string };
    assert.equal(body.remoteAccess, false);
    assert.equal(body.code, "LOCAL_JOURNAL_REQUIRED");
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(Object.hasOwn(body, "state"), false);
  }
});

test("integration status never advertises an active remote connection", async () => {
  const response = await integrationStatus();
  assert.deepEqual(await response.json(), { configured: false, remoteAccess: false, mode: "local-only" });
});

test("new integration credentials cannot be issued", async () => {
  const response = await issueCredential();
  assert.equal(response.status, 410);
  const body = await response.json() as { remoteAccess: boolean; code: string };
  assert.equal(body.remoteAccess, false);
  assert.equal(Object.hasOwn(body, "token"), false);
});

test("MCP discovery advertises connection information only", async () => {
  const { response, body } = await rpc("tools/list");
  assert.equal(response.status, 200);
  assert.deepEqual(body.result.tools.map(tool => tool.name), ["get_connection_info"]);
  assert.equal(body.result.tools[0].annotations.readOnlyHint, true);
});

test("all former health tools are disabled for native identity and former tokens", async () => {
  const oldTools = ["get_summary", "list_entries", "get_goals", "log_food", "log_exercise", "log_weight", "log_water", "update_goals"];
  const credentials = [
    {},
    { authorization: "Bearer form_" + "a".repeat(64) },
    { "oai-authenticated-user-id": "test-owner", "oai-authenticated-user-email": "owner@example.test" },
  ];
  for (const identity of credentials) for (const name of oldTools) {
    const { response, body } = await rpc("tools/call", { name, arguments: { date: "2026-10-30", secretSentinel: "must-not-be-reflected" } }, identity);
    assert.equal(response.status, 200);
    assert.equal(body.result.isError, true, `${name} must fail closed`);
    assert.equal(JSON.parse(body.result.content[0].text).code, "EXPLICIT_SHARING_REQUIRED");
    assert.equal(JSON.stringify(body).includes("must-not-be-reflected"), false);
  }
});

test("connection info contains no personal records", async () => {
  const { body } = await rpc("tools/call", { name: "get_connection_info", arguments: {} });
  const info = JSON.parse(body.result.content[0].text);
  assert.equal(info.mode, "local-only");
  assert.equal(info.remoteJournalAccess, false);
  for (const name of ["entries", "profile", "goals", "weight", "calories"]) assert.equal(Object.hasOwn(info, name), false);
});

test("connection info rejects arguments rather than forwarding data", async () => {
  const { body } = await rpc("tools/call", { name: "get_connection_info", arguments: { name: "private record" } });
  assert.equal(body.error.code, -32602);
  assert.equal(JSON.stringify(body).includes("private record"), false);
});

test("MCP retains initialization and native discovery compatibility", async () => {
  const initialized = await rpc("initialize", { protocolVersion: "2025-03-26" });
  assert.equal(initialized.body.result.protocolVersion, "2025-03-26");
  assert.equal(initialized.body.result.serverInfo.version, "2.0.0");
  const discovery = await rpc("server/discover");
  assert.ok(discovery.body.result.supportedVersions.includes("2026-07-28"));
});

test("cross-origin MCP requests are rejected", async () => {
  const { response } = await rpc("tools/list", {}, { origin: "https://unrelated.example" });
  assert.equal(response.status, 403);
});

test("oversized and malformed MCP inputs fail without echoing input", async () => {
  for (const body of ["{", "x".repeat(20_000)]) {
    const response = await mcp(new Request(`${origin}/mcp`, { method: "POST", headers, body }));
    assert.equal(response.status, 400);
    assert.equal((await response.json() as RpcReply).error.code, -32700);
  }
});

test("notifications have an empty accepted response", async () => {
  const response = await mcp(new Request(`${origin}/mcp`, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) }));
  assert.equal(response.status, 202);
  assert.equal(await response.text(), "");
});
