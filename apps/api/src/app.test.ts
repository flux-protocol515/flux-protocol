import { describe, expect, it } from "vitest";
import { loadApiEnv } from "@flux/config/server";
import { createDbClient } from "@flux/db";
import { buildApp } from "./app";
import { createDeps } from "./deps";

// Uses the real wiring. The database URL points at a closed port, so any query fails like an outage.
const env = loadApiEnv({
  FLUX_NETWORK: "testnet",
  SUPABASE_URL: "http://127.0.0.1:9",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-key-placeholder",
  API_CORS_ORIGINS: "http://localhost:3000",
});

// The database client retries failed reads with backoff for about 7 seconds before giving up.
const DATABASE_OUTAGE_TIMEOUT_MS = 15_000;

const buildTestApp = () => buildApp(createDeps(env, createDbClient(env)));

describe("API", () => {
  it("health reports the active network", async () => {
    const app = await buildTestApp();
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.json()).toEqual({ status: "ok", network: "testnet" });
    expect(response.headers["x-request-id"]).toBeTruthy();
  });

  it("unknown endpoints use the standard error format", async () => {
    const app = await buildTestApp();
    const response = await app.inject({ method: "GET", url: "/api/v1/does-not-exist" });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe("NOT_FOUND");
  });

  it(
    "database failures do not leak details",
    async () => {
      const app = await buildTestApp();
      const response = await app.inject({ method: "GET", url: "/api/v1/providers" });
      expect(response.statusCode).toBe(500);
      expect(response.body).not.toContain("127.0.0.1");
    },
    DATABASE_OUTAGE_TIMEOUT_MS,
  );

  it("rejects invalid quote requests before touching the database", async () => {
    const app = await buildTestApp();
    const response = await app.inject({ method: "POST", url: "/api/v1/quotes", payload: { amount: "-1" } });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_FAILED");
  });

  it("requires an Idempotency-Key to create a transaction", async () => {
    const app = await buildTestApp();
    const payload = { quoteId: "7d1f7c52-8f5a-4c3e-9d55-0f6f2c1b9a10" };
    const response = await app.inject({ method: "POST", url: "/api/v1/transactions", payload });
    expect(response.statusCode).toBe(400);
  });
});
