import { randomUUID } from "node:crypto";
import Fastify, { type FastifyServerOptions } from "fastify";
import type { AppDeps } from "./context";
import { errorHandler, notFoundHandler } from "./errors";
import { registerSecurity } from "./plugins/security";
import { healthRoutes } from "./routes/health";
import { v1Routes } from "./routes/v1";

const REQUEST_ID_HEADER = "x-request-id";

export async function buildApp(deps: AppDeps, options: FastifyServerOptions = {}) {
  const app = Fastify({
    requestIdHeader: REQUEST_ID_HEADER,
    genReqId: () => randomUUID(),
    ...options,
  });

  app.addHook("onSend", async (request, reply) => {
    reply.header(REQUEST_ID_HEADER, request.id);
  });
  app.setErrorHandler(errorHandler);
  app.setNotFoundHandler(notFoundHandler);

  await registerSecurity(app, deps.env);
  await app.register((instance) => healthRoutes(instance, deps));
  await app.register((instance) => v1Routes(instance, deps), { prefix: "/api/v1" });
  return app;
}
