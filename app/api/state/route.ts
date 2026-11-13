export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
};

function localOnly() {
  return Response.json({
    error: "Cadence now saves your journal on this device. Refresh Cadence to use local storage. Existing hosted records can be imported from Data & privacy; automatic account access is disabled.",
    code: "LOCAL_JOURNAL_REQUIRED",
    remoteAccess: false,
  }, { status: 410, headers });
}

// Intentionally independent of identity and D1. Stale clients cannot pull or
// write a journal after this version switches to explicit local storage.
export async function GET() { return localOnly(); }
export async function PUT() { return localOnly(); }
