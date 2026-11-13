import { z } from "zod";

export const dynamic = "force-dynamic";
const responseHeaders = { "Cache-Control": "private, no-store", "Pragma": "no-cache", "X-Content-Type-Options": "nosniff" };
const supportedVersions = ["2026-07-28", "2025-06-18", "2025-03-26"];
const textResult = (value: unknown) => ({ content: [{ type: "text", text: JSON.stringify(value) }] });
const info = {
  mode: "local-only",
  remoteJournalAccess: false,
  message: "Cadence stores its journal on the user's device. This server cannot read or change those records. The user can open Cadence, choose a date and categories, review the summary, and explicitly share or copy it into Maple. No journal is sent automatically.",
  previousCredentials: "Previously issued Cadence credentials no longer grant journal access.",
};
const tools = [{
  name: "get_connection_info",
  description: "Explain Cadence's local-only storage and explicit sharing. Does not read any personal data. To review health records, ask the user to share a selected summary from Cadence.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
}];
const rpcSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.string(), z.number().finite(), z.null()]).optional(),
  method: z.string(),
  params: z.record(z.unknown()).optional(),
}).strict();
const rpcError = (id: string | number | null, code: number, message: string, status = 200) => Response.json({ jsonrpc: "2.0", id, error: { code, message } }, { status, headers: responseHeaders });

async function boundedBody(request: Request) {
  const maxBytes = 16_384;
  if (Number(request.headers.get("content-length") || 0) > maxBytes || !request.body) throw new Error("Invalid request size.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) { await reader.cancel(); throw new Error("Request is too large."); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== new URL(request.url).origin)) {
    return rpcError(null, -32000, "Origin is not allowed.", 403);
  }
  let raw: unknown;
  try { raw = await boundedBody(request); }
  catch { return rpcError(null, -32700, "A valid JSON request of at most 16 KiB is required.", 400); }
  const parsed = rpcSchema.safeParse(raw);
  if (!parsed.success) return rpcError(null, -32600, "Invalid JSON-RPC request.", 400);
  const rpc = parsed.data;
  if (rpc.id === undefined) return new Response(null, { status: 202, headers: responseHeaders });
  const result = (value: unknown) => Response.json({ jsonrpc: "2.0", id: rpc.id, result: value }, { headers: responseHeaders });
  if (rpc.method === "server/discover") return result({ supportedVersions, capabilities: { tools: {} }, serverInfo: { name: "Cadence Health", version: "2.0.0" } });
  if (rpc.method === "initialize") {
    const requested = rpc.params?.protocolVersion;
    return result({
      protocolVersion: typeof requested === "string" && supportedVersions.includes(requested) ? requested : "2025-06-18",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "Cadence Health", version: "2.0.0" },
      instructions: "Cadence is local-only. Never claim access to its journal or try legacy health tools. Ask the user to review and explicitly share a summary from Cadence when they want analysis.",
    });
  }
  if (rpc.method === "ping") return result({});
  if (rpc.method === "tools/list") return result({ tools });
  if (rpc.method !== "tools/call") return rpcError(rpc.id, -32601, "Method not found.");
  if (typeof rpc.params?.name !== "string") return rpcError(rpc.id, -32602, "A tool name is required.");
  if (rpc.params.name !== "get_connection_info") return result({
    ...textResult({ error: "Remote journal tools are disabled. Choose and share a summary from the Cadence app instead.", code: "EXPLICIT_SHARING_REQUIRED", remoteJournalAccess: false }),
    isError: true,
  });
  if (!z.object({}).strict().safeParse(rpc.params.arguments ?? {}).success) return rpcError(rpc.id, -32602, "This tool does not accept arguments.");
  return result(textResult(info));
}

// There are deliberately no imports of authentication, database, journal, or
// token helpers in this endpoint. Even older credentials cannot restore access.
export async function GET() {
  return Response.json({ error: "Use a JSON-RPC POST request. Cadence exposes connection information only." }, { status: 405, headers: { ...responseHeaders, Allow: "POST" } });
}
