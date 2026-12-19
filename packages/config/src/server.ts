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
  // StockReceiverFactory on Robinhood Chain. Stock purchases are not offered without it.
  STOCK_RECEIVER_FACTORY_ADDRESS: optionalField(evmAddressField),
  STOCK_SELL_ROUTER_ADDRESS: optionalField(evmAddressField),
});

const ethAmountField = z.string().regex(/^\d+(\.\d{1,18})?$/, "Must be an ETH amount such as 0.02");

const countryField = z.string().regex(/^[A-Z]{2}$/, "Must be two-letter country codes");

/** Rules for buying stocks. The defaults are conservative and can be changed without a release. */
const stockPolicySchema = z.object({
  // Largest purchase in whole USDC, for every stock. A stock with a thin pool has a lower limit.
  STOCK_MAX_ORDER_USDC: positiveIntField.default(100),
  STOCK_SLIPPAGE_BPS: positiveIntField.max(1_000).default(100),
  // Counted from the quote. After this the buyer may receive USDG instead of the stock.
  STOCK_RELEASE_AFTER_SECONDS: positiveIntField.min(1_800).default(3_600),
  STOCK_MAX_PRICE_DEVIATION_BPS: positiveIntField.default(300),
  // Feeds stand still while the stock market is closed; four days span a long weekend.
  STOCK_MAX_FEED_AGE_SECONDS: positiveIntField.default(345_600),
  // Countries where the issuer does not offer stock tokens. Purchases stay closed while it is empty.
  STOCK_BLOCKED_COUNTRIES: optionalField(csvListField.pipe(z.array(countryField).min(1))),
  // Shared with the edge proxy that reports the visitor's country, so nobody can fake the header.
  STOCK_EDGE_SECRET: optionalField(z.string().min(32)),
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
  ...stockPolicySchema.shape,
});

export const indexerEnvSchema = baseSchema.extend({
  ...supabaseSchema.shape,
  ...chainSchema.shape,
  INDEXER_POLL_INTERVAL_MS: positiveIntField.default(15_000),
  // The keeper logs an alert below these balances, in ETH. Each one pays for many transfers.
  KEEPER_MIN_PARENT_ETH: ethAmountField.default("0.02"),
  KEEPER_MIN_ROBINHOOD_ETH: ethAmountField.default("0.002"),
  KEEPER_BALANCE_INTERVAL_MS: positiveIntField.default(600_000),
  // How often the stock registry is refreshed from chain and public lists.
  STOCK_SYNC_INTERVAL_MS: positiveIntField.default(3_600_000),
  // Pause between two rounds of price updates for the enabled stocks.
  STOCK_PRICE_INTERVAL_MS: positiveIntField.default(60_000),
  // Same for the 24 hour history that new stocks borrow until a day of own prices is stored.
  STOCK_MARKET_INTERVAL_MS: positiveIntField.default(600_000),
  // A pool sets a stock's limit: the largest order whose immediate resale loses at most this much.
  STOCK_MAX_ROUND_TRIP_BPS: positiveIntField.default(100),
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
