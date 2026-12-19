import type { ApiEnv } from "@flux/config/server";
import type {
  AdminAuditLogsRepository,
  AssetsRepository,
  ProvidersRepository,
  RoutesRepository,
  StocksRepository,
} from "@flux/db";
import type { QuoteService } from "./services/quote-service";
import type { StockService } from "./services/stock-service";
import type { TransactionService } from "./services/transaction-service";

// All route dependencies are gathered here so tests can swap them easily.
export type AppDeps = {
  env: ApiEnv;
  assets: AssetsRepository;
  providers: ProvidersRepository;
  routes: RoutesRepository;
  adminAuditLogs: AdminAuditLogsRepository;
  stocks: StocksRepository;
  quoteService: QuoteService;
  stockService: StockService;
  transactionService: TransactionService;
};
