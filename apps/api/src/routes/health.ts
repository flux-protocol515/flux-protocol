import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../context";

export async function healthRoutes(app: FastifyInstance, deps: AppDeps) {
  app.get("/health", async () => ({ status: "ok", network: deps.env.FLUX_NETWORK }));
}
