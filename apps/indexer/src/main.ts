import pino from "pino";
import { loadIndexerEnv } from "@flux/config/server";
import {
  createDbClient,
  createQuotesRepository,
  createTransactionEventsRepository,
  createTransactionsRepository,
} from "@flux/db";
import { createProviderRegistry, createProvidersFromEnv } from "@flux/providers";
import { cctpKeeperJobs } from "./jobs/cctp-keeper-jobs";
import { expireUnsignedTransactionsJob } from "./jobs/expire-unsigned-transactions";
import { syncSourceStatusJob } from "./jobs/sync-source-status";
import type { Job } from "./jobs/types";
import { createKeeper } from "./keeper/keeper";
import { createJobRunner } from "./runner";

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

  const runner = createJobRunner(jobs, env.INDEXER_POLL_INTERVAL_MS, logger);
  const shutdown = async () => {
    await runner.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  logger.info({ providers: providers.list().map((provider) => provider.id) }, "indexer started");
  runner.start();
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
