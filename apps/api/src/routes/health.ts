import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../context";

type RpcStatus = "ok" | "unconfigured" | "unreachable";

async function probeJsonRpc(url: string | undefined, method: string): Promise<RpcStatus> {
  if (!url) return "unconfigured";
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: [] }),
      signal: AbortSignal.timeout(3000),
    });
    return res.ok ? "ok" : "unreachable";
  } catch {
    return "unreachable";
  }
}

export async function healthRoutes(app: FastifyInstance, deps: AppDeps) {
  app.get("/health", async () => ({ status: "ok", network: deps.env.FLUX_NETWORK }));

  app.get("/health/chains", async () => {
    const [sui, robinhood, parent] = await Promise.all([
      probeJsonRpc(deps.env.SUI_RPC_URL, "sui_getChainIdentifier"),
      probeJsonRpc(deps.env.RH_RPC_URL, "eth_chainId"),
      probeJsonRpc(deps.env.PARENT_CHAIN_RPC_URL, "eth_chainId"),
    ]);
    const ok = sui === "ok" && robinhood === "ok" && parent === "ok";
    return { status: ok ? "ok" : "degraded", network: deps.env.FLUX_NETWORK, chains: { sui, robinhood, parent } };
  });
}
