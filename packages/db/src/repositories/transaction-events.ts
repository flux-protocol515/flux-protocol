import type { DbClient } from "../client";
import type { Database } from "../database.types";
import { unwrap } from "../result";

export type TransactionEventRow = Database["public"]["Tables"]["transaction_events"]["Row"];

// Events are written by the database (insert trigger and transition_transaction), never directly.
export function createTransactionEventsRepository(db: DbClient) {
  return {
    async listByTransaction(transactionId: string): Promise<TransactionEventRow[]> {
      return unwrap(
        await db
          .from("transaction_events")
          .select("*")
          .eq("transaction_id", transactionId)
          .order("created_at", { ascending: true }),
      );
    },
  };
}

export type TransactionEventsRepository = ReturnType<typeof createTransactionEventsRepository>;
