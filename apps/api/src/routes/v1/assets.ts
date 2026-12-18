import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../../context";

export async function assetsRoutes(app: FastifyInstance, deps: AppDeps) {
  app.get("/assets", async () => {
    const assets = await deps.assets.listEnabled();
    return {
      data: assets.map(({ chain, symbol, token_address, decimals }) => ({
        chain,
        symbol,
        tokenAddress: token_address,
        decimals,
      })),
    };
  });
}
