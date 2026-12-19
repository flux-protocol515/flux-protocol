import { resolveApiUrl } from "@/lib/network";

const UPSTREAM_PATH = "/api/v1/rwa/sell-quotes";
const MAX_BODY_LENGTH = 2_000;
const TIMEOUT_MS = 30_000;

const failure = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

export async function POST(request: Request): Promise<Response> {
  const apiUrl = resolveApiUrl("mainnet");
  const secret = process.env.STOCK_EDGE_SECRET;
  if (!apiUrl || !secret) return failure(503, "STOCKS_UNAVAILABLE", "Stock sales are not available");
  const body = await request.text();
  if (body.length > MAX_BODY_LENGTH) return failure(400, "VALIDATION_FAILED", "Request is too large");
  try {
    const upstream = await fetch(new URL(UPSTREAM_PATH, apiUrl), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-flux-edge-secret": secret,
        "x-flux-country": request.headers.get("cf-ipcountry") ?? "",
      },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  } catch {
    return failure(503, "PROVIDER_UNAVAILABLE", "The quote could not be loaded. Try again.");
  }
}
