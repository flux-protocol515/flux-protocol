import { describe, expect, it } from "vitest";
import { EnvValidationError, loadApiEnv } from "./server";

const validEnv = {
  FLUX_NETWORK: "testnet",
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_SERVICE_ROLE_KEY: "secret-key-for-tests-only",
  API_CORS_ORIGINS: "http://localhost:3000, http://localhost:3001",
};

describe("loadApiEnv", () => {
  it("applies defaults and splits the origin list", () => {
    const env = loadApiEnv(validEnv);
    expect(env.API_PORT).toBe(4000);
    expect(env.API_CORS_ORIGINS).toEqual(["http://localhost:3000", "http://localhost:3001"]);
  });

  it("treats empty values as unset", () => {
    const env = loadApiEnv({ ...validEnv, RH_CHAIN_ID: "", RH_RPC_URL: "" });
    expect(env.RH_CHAIN_ID).toBeUndefined();
    expect(env.RH_RPC_URL).toBeUndefined();
  });

  it("never shows secret values when validation fails", () => {
    const secret = "secret-that-must-not-appear";
    const run = () => loadApiEnv({ ...validEnv, SUPABASE_URL: secret });
    expect(run).toThrow(EnvValidationError);
    expect(run).not.toThrow(secret);
  });
});
