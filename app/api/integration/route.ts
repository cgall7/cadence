export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
};

export async function GET() {
  return Response.json({ configured: false, remoteAccess: false, mode: "local-only" }, { headers });
}

export async function POST() {
  return Response.json({
    error: "Remote journal credentials are disabled. Open Cadence and choose the exact summary you want to share with Maple.",
    code: "EXPLICIT_SHARING_REQUIRED",
    remoteAccess: false,
  }, { status: 410, headers });
}

// Existing credentials are never honored by /mcp. This endpoint lets the
// authenticated owner also remove an old credential record if desired.
export async function DELETE(request: Request) {
  const [{ getChatGPTUser }, { assertSameOrigin, publicError, revokeIntegrationToken }] = await Promise.all([
    import("../../chatgpt-auth"), import("../../../lib/health"),
  ]);
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in to remove the old integration credential." }, { status: 401, headers });
  try {
    assertSameOrigin(request);
    await revokeIntegrationToken(user.userId);
    return Response.json({ configured: false, remoteAccess: false, revoked: true }, { headers });
  } catch (error) {
    const result = publicError(error);
    return Response.json(result, { status: result.status, headers });
  }
}
