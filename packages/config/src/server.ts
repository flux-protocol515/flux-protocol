import { z } from "zod";
import {
  csvListField,
  networkField,
  optionalField,
  optionalUrlField,
  portField,
  positiveIntField,
  urlField,
} from "./fields";
import { parseEnv } from "./parse-env";

// Server-only env. This module must NOT be imported from apps/web
// (enforced by the ESLint no-restricted-imports rule).
const baseSchema = z.object({
  FLUX_NETWORK: networkField,
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
});

const supabaseSchema = z.object({
  SUPABASE_URL: urlField,
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
});

// Robinhood Chain RPC and chain id are not verified yet (Phase 0), so they are optional for now.
const chainSchema = z.object({
  SUI_RPC_URL: optionalUrlField,
  RH_RPC_URL: optionalUrlField,
  RH_CHAIN_ID: optionalField(z.coerce.number().int().positive()),
});

export const apiEnvSchema = baseSchema.extend({
  ...supabaseSchema.shape,
  ...chainSchema.shape,
  API_PORT: portField.default(4000),
  API_HOST: z.string().default("0.0.0.0"),
  API_CORS_ORIGINS: csvListField,
  API_RATE_LIMIT_PER_MINUTE: positiveIntField.default(60),
});

export const indexerEnvSchema = baseSchema.extend({
  ...supabaseSchema.shape,
  ...chainSchema.shape,
  INDEXER_POLL_INTERVAL_MS: positiveIntField.default(15_000),
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;
export type IndexerEnv = z.infer<typeof indexerEnvSchema>;
export type SupabaseEnv = z.infer<typeof supabaseSchema>;

export function loadApiEnv(source: NodeJS.ProcessEnv = process.env): ApiEnv {
  return parseEnv(apiEnvSchema, source);
}

export function loadIndexerEnv(source: NodeJS.ProcessEnv = process.env): IndexerEnv {
  return parseEnv(indexerEnvSchema, source);
}

export { EnvValidationError } from "./parse-env";
