import pino from "pino";
import { loadIndexerEnv } from "@flux/config/server";
import { createDbClient, createTransactionsRepository } from "@flux/db";
import { createProviderRegistry } from "@flux/providers";
import { trackActiveTransactionsJob } from "./jobs/track-active-transactions";
import { createJobRunner } from "./runner";

function main() {
  const env = loadIndexerEnv();
  const logger = pino({ level: env.LOG_LEVEL, base: { service: "indexer", network: env.FLUX_NETWORK } });
  const db = createDbClient(env);
  // Provider adapters are registered once they pass Phase 0 verification.
  const providers = createProviderRegistry([]);

  const runner = createJobRunner(
    [trackActiveTransactionsJob(createTransactionsRepository(db), providers)],
    env.INDEXER_POLL_INTERVAL_MS,
    logger,
  );

  const shutdown = async () => {
    await runner.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  logger.info("indexer started");
  runner.start();
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
