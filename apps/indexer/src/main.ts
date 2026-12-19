import pino from "pino";
import { loadIndexerEnv, type IndexerEnv } from "@flux/config/server";
import {
  createDbClient,
  createQuotesRepository,
  createStockLogosRepository,
  createStocksRepository,
  createTransactionEventsRepository,
  createTransactionsRepository,
  type DbClient,
} from "@flux/db";
import { DEPLOYMENTS } from "@flux/domain";
import {
  createMarketDataFromEnv,
  createProviderRegistry,
  createProvidersFromEnv,
  createSharePriceReaderFromEnv,
  createStocksContext,
} from "@flux/providers";
import { cctpKeeperJobs } from "./jobs/cctp-keeper-jobs";
import { checkKeeperBalanceJob } from "./jobs/check-keeper-balance";
import { expireUnsignedTransactionsJob } from "./jobs/expire-unsigned-transactions";
import { syncSourceStatusJob } from "./jobs/sync-source-status";
import { syncStockMarketsJob } from "./jobs/sync-stock-markets";
import { syncStockPricesJob } from "./jobs/sync-stock-prices";
import { syncStocksJob } from "./jobs/sync-stocks";
import type { Job } from "./jobs/types";
import { createKeeper } from "./keeper/keeper";
import { createJobRunner } from "./runner";

function createStockJobs(env: IndexerEnv, db: DbClient): Job[] {
  const context = createStocksContext(env);
  if (!context) return [];
  return [
    syncStocksJob({
      context,
      chainId: DEPLOYMENTS[env.FLUX_NETWORK].robinhood.chainId,
      stocks: createStocksRepository(db),
      logos: createStockLogosRepository(db),
      maxRoundTripBps: env.STOCK_MAX_ROUND_TRIP_BPS,
    }),
  ];
}

function createMarketJobs(env: IndexerEnv, db: DbClient): Job[] {
  const marketData = createMarketDataFromEnv(env);
  return marketData ? [syncStockMarketsJob(createStocksRepository(db), marketData)] : [];
}

function createPriceJobs(env: IndexerEnv, db: DbClient): Job[] {
  const readPrice = createSharePriceReaderFromEnv(env);
  return readPrice ? [syncStockPricesJob(createStocksRepository(db), readPrice)] : [];
}

function main() {
  const env = loadIndexerEnv();
  const logger = pino({ level: env.LOG_LEVEL, base: { service: "indexer", network: env.FLUX_NETWORK } });
  const db = createDbClient(env);
  const transactions = createTransactionsRepository(db);
  const providers = createProviderRegistry(createProvidersFromEnv(env));
  const keeper = createKeeper(env);

  const jobs: Job[] = [
    syncSourceStatusJob(transactions, providers),
    expireUnsignedTransactionsJob(transactions),
  ];
  if (keeper) {
    const quotes = createQuotesRepository(db);
    jobs.push(
      ...cctpKeeperJobs({ transactions, quotes, events: createTransactionEventsRepository(db), keeper }),
    );
  } else logger.warn("keeper is not configured; transfers will not be forwarded");

  const runners = [
    createJobRunner(jobs, env.INDEXER_POLL_INTERVAL_MS, logger),
    // The stock sync takes minutes, so it runs beside the transfer jobs and never delays them.
    createJobRunner(createStockJobs(env, db), env.STOCK_SYNC_INTERVAL_MS, logger),
    createJobRunner(createPriceJobs(env, db), env.STOCK_PRICE_INTERVAL_MS, logger),
    createJobRunner(createMarketJobs(env, db), env.STOCK_MARKET_INTERVAL_MS, logger),
  ];
  if (keeper)
    runners.push(
      createJobRunner([checkKeeperBalanceJob(keeper, env)], env.KEEPER_BALANCE_INTERVAL_MS, logger),
    );
  const shutdown = async () => {
    await Promise.all(runners.map((runner) => runner.stop()));
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  logger.info({ providers: providers.list().map((provider) => provider.id) }, "indexer started");
  for (const runner of runners) runner.start();
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
