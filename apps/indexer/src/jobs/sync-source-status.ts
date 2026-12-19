import { HAPPY_PATH_STATUSES, type TransactionStatus } from "@flux/domain";
import type { TransactionRow, TransactionsRepository } from "@flux/db";
import type { ProviderRegistry } from "@flux/providers";
import { hasElapsed, SOURCE_TIMEOUT_MS } from "../keeper/timeouts";
import { perTransactionJob } from "./per-transaction-job";
import type { Job } from "./types";

const HAPPY_PATH: readonly TransactionStatus[] = HAPPY_PATH_STATUSES;

/** Statuses between `from` (exclusive) and `to` (inclusive), so every step gets its own event. */
function happyPathSteps(from: TransactionStatus, to: TransactionStatus): TransactionStatus[] {
  const start = HAPPY_PATH.indexOf(from);
  const end = HAPPY_PATH.indexOf(to);
  if (start < 0 || end <= start) return [];
  return HAPPY_PATH.slice(start + 1, end + 1);
}

async function advance(transactions: TransactionsRepository, row: TransactionRow, target: TransactionStatus) {
  let current: TransactionStatus = row.status;
  for (const next of happyPathSteps(current, target)) {
    await transactions.transition({ id: row.id, from: current, to: next });
    current = next;
  }
}

/**
 * Closes a source transaction that failed or was never seen. An EVM wallet can replace a pending
 * transaction, so a missing 0x hash may still have burned funds: a person checks that case.
 */
async function closeSource(transactions: TransactionsRepository, row: TransactionRow, errorCode: string) {
  const replaceable = errorCode === "SOURCE_NOT_FOUND" && row.source_tx_hash?.startsWith("0x");
  const unsure = replaceable || row.status !== "SOURCE_SUBMITTED";
  await transactions.transition({
    id: row.id,
    from: row.status,
    to: unsure ? "MANUAL_REVIEW" : "SOURCE_FAILED",
    payload: { errorCode },
  });
}

/** A digest the provider never sees is closed after SOURCE_TIMEOUT_MS. */
const isLost = (row: TransactionRow, status: TransactionStatus) =>
  row.status === "SOURCE_SUBMITTED" &&
  status === "SOURCE_SUBMITTED" &&
  hasElapsed(row.updated_at, SOURCE_TIMEOUT_MS);

/** Follows submitted source transactions until the provider has taken over the transfer. */
export function syncSourceStatusJob(transactions: TransactionsRepository, providers: ProviderRegistry): Job {
  return perTransactionJob({
    name: "sync-source-status",
    statuses: ["SOURCE_SUBMITTED", "SOURCE_CONFIRMED"],
    transactions,
    batchSize: 50,
    async handle(row) {
      const adapter = providers.get(row.provider_id);
      if (!adapter || !row.source_tx_hash) return;
      const { status } = await adapter.getTransactionStatus(row.source_tx_hash);
      if (isLost(row, status)) await closeSource(transactions, row, "SOURCE_NOT_FOUND");
      else if (status === "SOURCE_FAILED") await closeSource(transactions, row, "SOURCE_REVERTED");
      else await advance(transactions, row, status);
    },
  });
}
