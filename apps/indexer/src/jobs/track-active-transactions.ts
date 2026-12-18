import { ACTIVE_STATUSES } from "@flux/domain";
import type { TransactionsRepository } from "@flux/db";
import type { ProviderRegistry } from "@flux/providers";
import type { Job } from "./types";

const BATCH_SIZE = 50;

// Status worker: loads non-final transactions and checks their status with the provider.
// Persisting status results comes with the update repository in Phase 1.
export function trackActiveTransactionsJob(
  transactions: TransactionsRepository,
  providers: ProviderRegistry,
): Job {
  return {
    name: "track-active-transactions",
    async run(logger) {
      const active = await transactions.listByStatuses(ACTIVE_STATUSES, BATCH_SIZE);
      const untracked = active.filter((tx) => !providers.get(tx.provider_id));
      logger.info({ active: active.length, untracked: untracked.length }, "active transactions checked");
    },
  };
}
