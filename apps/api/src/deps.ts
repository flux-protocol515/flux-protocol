import type { ApiEnv } from "@flux/config/server";
import {
  createAssetsRepository,
  createProvidersRepository,
  createQuotesRepository,
  createRoutesRepository,
  createTransactionEventsRepository,
  createTransactionsRepository,
  type DbClient,
} from "@flux/db";
import { createProviderRegistry } from "@flux/providers";
import type { AppDeps } from "./context";
import { createQuoteService } from "./services/quote-service";
import { createTransactionService } from "./services/transaction-service";

/** Wires repositories, provider adapters and services. Used by main and by tests. */
export function createDeps(env: ApiEnv, db: DbClient): AppDeps {
  // Real adapters are registered here once they pass Phase 0 verification.
  const registry = createProviderRegistry([]);
  const providers = createProvidersRepository(db);
  const quotes = createQuotesRepository(db);
  const transactions = createTransactionsRepository(db);
  return {
    env,
    assets: createAssetsRepository(db),
    providers,
    quoteService: createQuoteService({ registry, routes: createRoutesRepository(db), providers, quotes }),
    transactionService: createTransactionService({
      registry,
      quotes,
      transactions,
      events: createTransactionEventsRepository(db),
    }),
  };
}
