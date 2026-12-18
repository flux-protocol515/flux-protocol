import type { ApiEnv } from "@flux/config/server";
import type { AssetsRepository, ProvidersRepository } from "@flux/db";
import type { QuoteService } from "./services/quote-service";
import type { TransactionService } from "./services/transaction-service";

// All route dependencies are gathered here so tests can swap them easily.
export type AppDeps = {
  env: ApiEnv;
  assets: AssetsRepository;
  providers: ProvidersRepository;
  quoteService: QuoteService;
  transactionService: TransactionService;
};
