import { DataUnavailableError, normalizeUsage } from "@/lib/normalize";
import { loadUsage } from "@/lib/server/usage-loader";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    return Response.json(normalizeUsage(await loadUsage()), { headers });
  } catch {
    const { code, message } = new DataUnavailableError();
    return Response.json({ error: { code, message } }, { status: 500, headers });
  }
}
