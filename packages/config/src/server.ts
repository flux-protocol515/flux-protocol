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

const evmAddressField = z.string().regex(/^0x[0-9a-fA-F]{40}$/, "Must be an EVM address");

// Chain access. The cctp-path provider is registered only when the Sui RPC, the parent-chain
// RPC, the forwarder factory address and the keeper fee recipient are all set.
const chainSchema = z.object({
  SUI_RPC_URL: optionalUrlField,
  RH_RPC_URL: optionalUrlField,
  RH_CHAIN_ID: optionalField(z.coerce.number().int().positive()),
  PARENT_CHAIN_RPC_URL: optionalUrlField,
  FORWARDER_FACTORY_ADDRESS: optionalField(evmAddressField),
  REVERSE_FORWARDER_FACTORY_ADDRESS: optionalField(evmAddressField),
  // Parent-chain address that receives the keeper fee, normally the keeper's own address.
  KEEPER_FEE_RECIPIENT: optionalField(evmAddressField),
});

export const apiEnvSchema = baseSchema.extend({
  ...supabaseSchema.shape,
  ...chainSchema.shape,
  API_PORT: portField.default(4000),
  API_HOST: z.string().default("0.0.0.0"),
  API_CORS_ORIGINS: csvListField,
  API_RATE_LIMIT_PER_MINUTE: positiveIntField.default(60),
  // Admin kill-switch bearer token (optional; admin endpoints stay closed when unset).
  ADMIN_API_KEY: optionalField(z.string().min(20)),
});

export const indexerEnvSchema = baseSchema.extend({
  ...supabaseSchema.shape,
  ...chainSchema.shape,
  INDEXER_POLL_INTERVAL_MS: positiveIntField.default(15_000),
  // Hot wallet that pays parent-chain gas for receiveMessage and forward. It never holds user funds.
  KEEPER_PRIVATE_KEY: optionalField(z.string().regex(/^0x[0-9a-fA-F]{64}$/, "Must be a 32-byte hex key")),
  // Sui hot wallet that pays gas to mint Robinhood to Sui transfers. It never holds user funds.
  KEEPER_SUI_PRIVATE_KEY: optionalField(
    z.string().regex(/^suiprivkey1[0-9a-z]+$/, "Must be a suiprivkey1... key"),
  ),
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
