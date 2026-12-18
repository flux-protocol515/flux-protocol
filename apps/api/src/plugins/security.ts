import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import type { FastifyInstance } from "fastify";
import type { ApiEnv } from "@flux/config/server";

// Strict CORS (allowlisted origins only), security headers, and per-IP rate limiting.
export async function registerSecurity(app: FastifyInstance, env: ApiEnv) {
  await app.register(helmet);
  await app.register(cors, {
    origin: env.API_CORS_ORIGINS,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Idempotency-Key"],
    exposedHeaders: ["X-Request-Id"],
  });
  await app.register(rateLimit, { max: env.API_RATE_LIMIT_PER_MINUTE, timeWindow: "1 minute" });
}
