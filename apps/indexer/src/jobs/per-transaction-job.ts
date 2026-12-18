import type { TransactionStatus } from "@flux/domain";
import type { TransactionRow, TransactionsRepository } from "@flux/db";
import type { Logger } from "pino";
import type { Job } from "./types";

export type PerTransactionJobOptions = {
  name: string;
  statuses: readonly TransactionStatus[];
  transactions: TransactionsRepository;
  /** Only transactions of this provider. */
  providerId?: string;
  batchSize?: number;
  handle(row: TransactionRow, logger: Logger): Promise<void>;
};

/** Runs `handle` for each matching transaction. One failing transaction does not block the rest. */
export function perTransactionJob(options: PerTransactionJobOptions): Job {
  const { name, statuses, transactions, providerId, batchSize = 20, handle } = options;
  return {
    name,
    async run(logger) {
      const rows = await transactions.listByStatuses(statuses, batchSize, providerId);
      for (const row of rows) {
        const rowLogger = logger.child({ transactionId: row.id });
        await handle(row, rowLogger).catch((err: unknown) => rowLogger.error({ err }, `${name} failed`));
      }
    },
  };
}
