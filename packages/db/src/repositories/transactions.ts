import { assertTransition, type TransactionStatus } from "@flux/domain";
import type { DbClient } from "../client";
import type { Database, Json } from "../database.types";
import { DbError, unwrap, unwrapMaybe } from "../result";

export type TransactionRow = Database["public"]["Tables"]["transactions"]["Row"];
export type TransactionInsert = Database["public"]["Tables"]["transactions"]["Insert"];

export type TransitionInput = {
  id: string;
  from: TransactionStatus;
  to: TransactionStatus;
  /**
   * Recorded on the event. sourceTxHash, destinationTxHash, errorCode, settledAsset and settledAmount
   * are also copied to the row.
   */
  payload?: Json;
};

function createTransactionQueries(db: DbClient) {
  return {
    async findById(id: string): Promise<TransactionRow | null> {
      return unwrapMaybe(await db.from("transactions").select("*").eq("id", id).maybeSingle());
    },
    async findByIdempotencyKey(key: string): Promise<TransactionRow | null> {
      return unwrapMaybe(await db.from("transactions").select("*").eq("idempotency_key", key).maybeSingle());
    },
    async listBySender(sender: string, limit: number): Promise<TransactionRow[]> {
      return unwrap(
        await db
          .from("transactions")
          .select("*")
          .eq("sender", sender)
          .order("created_at", { ascending: false })
          .limit(limit),
      );
    },
    /** Oldest-updated first, so every transaction gets its turn. */
    async listByStatuses(
      statuses: readonly TransactionStatus[],
      limit: number,
      providerId?: string,
    ): Promise<TransactionRow[]> {
      const query = db
        .from("transactions")
        .select("*")
        .in("status", [...statuses]);
      const scoped = providerId ? query.eq("provider_id", providerId) : query;
      return unwrap(await scoped.order("updated_at", { ascending: true }).limit(limit));
    },
  };
}

/**
 * The only way to change a status. Rules are checked here, the change and its event are
 * written atomically by the database, and repeating the same call is a no-op.
 */
async function transitionTransaction(
  db: DbClient,
  { id, from, to, payload }: TransitionInput,
): Promise<TransactionRow> {
  if (from !== to) assertTransition(from, to);
  const rows = unwrap(
    await db.rpc("transition_transaction", {
      p_transaction_id: id,
      p_from: from,
      p_to: to,
      p_payload: payload ?? null,
    }),
  );
  const [row] = rows;
  if (!row) throw new DbError("Transition returned no row");
  return row;
}

export function createTransactionsRepository(db: DbClient) {
  return {
    ...createTransactionQueries(db),
    async create(transaction: TransactionInsert): Promise<TransactionRow> {
      return unwrap(await db.from("transactions").insert(transaction).select("*").single());
    },
    transition: (input: TransitionInput) => transitionTransaction(db, input),
  };
}

export type TransactionsRepository = ReturnType<typeof createTransactionsRepository>;
