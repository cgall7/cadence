import { z } from "zod";
import { getChatGPTUser } from "../../chatgpt-auth";
import { assertSameOrigin, HealthError, publicError, readBoundedJson, readHealthState } from "../../../lib/health";

export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
};
const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read") }).strict(),
  z.object({
    action: z.literal("delete"),
    expectedVersion: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER - 1),
    confirmation: z.literal("DELETE SERVER COPY"),
  }).strict(),
]);

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in to manage your previous hosted journal." }, { status: 401, headers });
  try {
    assertSameOrigin(request);
    const input = bodySchema.parse(await readBoundedJson(request, 1_024));
    if (input.action === "read") return Response.json(await readHealthState(user.userId), { headers });

    const [{ getDb }, { healthState, mcpTokens }, { and, eq, notExists }] = await Promise.all([
      import("../../../db/index"), import("../../../db/schema"), import("drizzle-orm"),
    ]);
    const db = getDb();
    // D1 batches are atomic. The version condition protects a changed hosted
    // copy, and the second query cannot revoke credentials while it remains.
    const results = await db.batch([
      db.delete(healthState)
        .where(and(eq(healthState.userId, user.userId), eq(healthState.version, input.expectedVersion)))
        .returning({ userId: healthState.userId }),
      db.delete(mcpTokens).where(and(
        eq(mcpTokens.userId, user.userId),
        notExists(db.select({ userId: healthState.userId }).from(healthState).where(eq(healthState.userId, user.userId))),
      )),
    ]);
    if (!results[0].length) throw new HealthError("The hosted copy changed or was already removed. Check it again before deleting.", 409);
    return Response.json({ deleted: true, remoteAccess: false }, { headers });
  } catch (error) {
    const result = publicError(error);
    return Response.json(result, { status: result.status, headers });
  }
}

export async function GET() {
  return Response.json({ error: "Use the explicit import action in Cadence's Data & privacy screen." }, { status: 405, headers: { ...headers, Allow: "POST" } });
}
