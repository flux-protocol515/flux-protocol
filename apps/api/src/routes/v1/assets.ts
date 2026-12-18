import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../../context";
import { toAssetView } from "../../services/views";

export async function assetsRoutes(app: FastifyInstance, deps: AppDeps) {
  app.get("/assets", async () => {
    const assets = await deps.assets.listEnabled();
    return { data: assets.map(toAssetView) };
  });
}
