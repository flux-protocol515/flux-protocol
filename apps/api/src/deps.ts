import type { ApiEnv } from "@flux/config/server";
import {
  createAdminAuditLogsRepository,
  createAssetsRepository,
  createProvidersRepository,
  createQuotesRepository,
  createRoutesRepository,
  createStockLogosRepository,
  createStocksRepository,
  createTransactionEventsRepository,
  createTransactionsRepository,
  type DbClient,
} from "@flux/db";
import {
  createProviderRegistry,
  createProvidersFromEnv,
  createStockQuoterFromEnv,
  createStockSellQuoterFromEnv,
} from "@flux/providers";
import type { AppDeps } from "./context";
import { createQuoteService } from "./services/quote-service";
import { createStockService } from "./services/stock-service";
import { createTransactionService } from "./services/transaction-service";

/** Wires repositories, provider adapters and services. Used by main and by tests. */
export function createDeps(env: ApiEnv, db: DbClient): AppDeps {
  const registry = createProviderRegistry(createProvidersFromEnv(env));
  const providers = createProvidersRepository(db);
  const quotes = createQuotesRepository(db);
  const transactions = createTransactionsRepository(db);
  const routes = createRoutesRepository(db);
  const stocks = createStocksRepository(db);
  return {
    env,
    assets: createAssetsRepository(db),
    providers,
    routes,
    stocks,
    adminAuditLogs: createAdminAuditLogsRepository(db),
    quoteService: createQuoteService({ registry, routes, providers, quotes }),
    stockService: createStockService({
      policy: env,
      stocks,
      logos: createStockLogosRepository(db),
      providers,
      quotes,
      quoter: createStockQuoterFromEnv(env),
      sellQuoter: createStockSellQuoterFromEnv(env),
    }),
    transactionService: createTransactionService({
      registry,
      quotes,
      transactions,
      events: createTransactionEventsRepository(db),
    }),
  };
}
