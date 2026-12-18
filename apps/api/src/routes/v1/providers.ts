import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../../context";

export async function providersRoutes(app: FastifyInstance, deps: AppDeps) {
  app.get("/providers", async () => {
    const providers = await deps.providers.listEnabled();
    return { data: providers.map(({ id, name }) => ({ id, name })) };
  });
}
