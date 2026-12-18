import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../../context";
import { listTransferRoutes } from "../../services/route-catalog";

export async function routesRoutes(app: FastifyInstance, deps: AppDeps) {
  app.get("/routes", async () => ({ data: await listTransferRoutes(deps) }));
}
