import type { Network } from "@flux/domain";

export type McpConfig = {
  apiUrl: string;
  webUrl: string;
  network: Network;
  stockEdgeSecret?: string;
  port: number;
  host: string;
};

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): McpConfig {
  const network: Network = env.FLUX_NETWORK === "testnet" ? "testnet" : "mainnet";
  const port = Number(env.PORT || 4002);
  return {
    apiUrl: trimTrailingSlash(env.FLUX_API_URL || "https://api.fluxprotocol.network"),
    webUrl: trimTrailingSlash(env.FLUX_WEB_URL || "https://fluxprotocol.network"),
    network,
    stockEdgeSecret: env.FLUX_STOCK_EDGE_SECRET?.trim() || undefined,
    port: Number.isFinite(port) && port > 0 ? port : 4002,
    host: env.HOST?.trim() || "0.0.0.0",
  };
}
