import type { TransactionsRepository } from "@flux/db";
import { hasElapsed, UNSIGNED_TIMEOUT_MS } from "../keeper/timeouts";
import { perTransactionJob } from "./per-transaction-job";
import type { Job } from "./types";

/**
 * Closes transactions that waited too long for a signature. There is no public cancel endpoint:
 * without user auth anyone could cancel someone else's transfer right before they sign it.
 */
export function expireUnsignedTransactionsJob(transactions: TransactionsRepository): Job {
  return perTransactionJob({
    name: "expire-unsigned-transactions",
    statuses: ["AWAITING_USER_SIGNATURE"],
    transactions,
    batchSize: 100,
    async handle(row) {
      if (!hasElapsed(row.updated_at, UNSIGNED_TIMEOUT_MS)) return;
      await transactions.transition({
        id: row.id,
        from: "AWAITING_USER_SIGNATURE",
        to: "QUOTE_EXPIRED",
        payload: { errorCode: "NOT_SIGNED" },
      });
    },
  });
}
