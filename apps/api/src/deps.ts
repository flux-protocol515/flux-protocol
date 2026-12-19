import type { ApiEnv } from "@flux/config/server";
import {
  createAdminAuditLogsRepository,
  createAssetsRepository,
  createProvidersRepository,
  createQuotesRepository,
  createRoutesRepository,
  createTransactionEventsRepository,
  createTransactionsRepository,
  type DbClient,
} from "@flux/db";
import { createProviderRegistry, createProvidersFromEnv } from "@flux/providers";
import type { AppDeps } from "./context";
import { createQuoteService } from "./services/quote-service";
import { createTransactionService } from "./services/transaction-service";

/** Wires repositories, provider adapters and services. Used by main and by tests. */
export function createDeps(env: ApiEnv, db: DbClient): AppDeps {
  const registry = createProviderRegistry(createProvidersFromEnv(env));
  const providers = createProvidersRepository(db);
  const quotes = createQuotesRepository(db);
  const transactions = createTransactionsRepository(db);
  const routes = createRoutesRepository(db);
  return {
    env,
    assets: createAssetsRepository(db),
    providers,
    routes,
    adminAuditLogs: createAdminAuditLogsRepository(db),
    quoteService: createQuoteService({ registry, routes, providers, quotes }),
    transactionService: createTransactionService({
      registry,
      quotes,
      transactions,
      events: createTransactionEventsRepository(db),
    }),
  };
}
