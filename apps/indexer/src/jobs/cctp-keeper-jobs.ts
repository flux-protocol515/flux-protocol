import type {
  QuotesRepository,
  TransactionEventsRepository,
  TransactionRow,
  TransactionsRepository,
} from "@flux/db";
import { CCTP_PATH_PROVIDER_ID } from "@flux/providers";
import type { Logger } from "pino";
import { isHex, type Hex } from "viem";
import { findArrival } from "../keeper/arrival";
import type { Keeper } from "../keeper/keeper";
import { isReverseQuote, loadPayload } from "../keeper/payload";
import { refundTransfer } from "../keeper/refund";
import { relayTransfer } from "../keeper/relay";
import { ARRIVAL_TIMEOUT_MS, hasElapsed } from "../keeper/timeouts";
import { perTransactionJob } from "./per-transaction-job";
import type { Job } from "./types";

export type KeeperJobDeps = {
  transactions: TransactionsRepository;
  quotes: QuotesRepository;
  events: TransactionEventsRepository;
  keeper: Keeper;
};

const scope = (deps: KeeperJobDeps) => ({
  transactions: deps.transactions,
  providerId: CCTP_PATH_PROVIDER_ID,
});

async function forwardOrExpire(deps: KeeperJobDeps, row: TransactionRow, logger: Logger) {
  if (!row.source_tx_hash || (await isReverseQuote(deps.quotes, row.quote_id))) return;
  const payload = await loadPayload(deps.quotes, row.quote_id);
  if (BigInt(Math.floor(Date.now() / 1000)) >= payload.terms.refundAfter) {
    await deps.transactions.transition({
      id: row.id,
      from: "PROVIDER_PROCESSING",
      to: "REFUND_PENDING",
      payload: { errorCode: "FORWARD_EXPIRED" },
    });
    return;
  }
  const result = await relayTransfer(deps.keeper, row.source_tx_hash, payload);
  if (!result) return;
  // destination_tx_hash is set once the mint is seen on Robinhood Chain, not here.
  await deps.transactions.transition({
    id: row.id,
    from: "PROVIDER_PROCESSING",
    to: "DESTINATION_SUBMITTED",
    payload: result,
  });
  logger.info({ forwardTxHash: result.forwardTxHash }, "transfer forwarded to Robinhood Chain");
}

/** The PATH receipt recorded when the transfer was forwarded; it identifies the send on both chains. */
async function pathReceipt(events: TransactionEventsRepository, transactionId: string): Promise<Hex> {
  const forwarded = (await events.listByTransaction(transactionId)).find(
    (event) => event.new_status === "DESTINATION_SUBMITTED",
  );
  const payload: unknown = forwarded?.event_payload;
  const value =
    payload && typeof payload === "object" && "pathReceipt" in payload ? payload.pathReceipt : null;
  if (!isHex(value)) throw new Error("Forward event has no pathReceipt");
  return value;
}

async function confirmArrival(deps: KeeperJobDeps, row: TransactionRow) {
  const arrival = await findArrival(deps.keeper, await pathReceipt(deps.events, row.id));
  const change = { id: row.id, from: "DESTINATION_SUBMITTED" } as const;
  if (arrival.state === "arrived")
    await deps.transactions.transition({
      ...change,
      to: "COMPLETED",
      payload: { destinationTxHash: arrival.txHash },
    });
  else if (arrival.state === "failed")
    await deps.transactions.transition({
      ...change,
      to: "MANUAL_REVIEW",
      payload: { errorCode: `PATH_${arrival.code}` },
    });
  else if (hasElapsed(row.updated_at, ARRIVAL_TIMEOUT_MS))
    await deps.transactions.transition({
      ...change,
      to: "MANUAL_REVIEW",
      payload: { errorCode: "ARRIVAL_TIMEOUT" },
    });
}

async function refund(deps: KeeperJobDeps, row: TransactionRow, logger: Logger) {
  if (!row.source_tx_hash || (await isReverseQuote(deps.quotes, row.quote_id))) return;
  const refundTxHash = await refundTransfer(
    deps.keeper,
    row.source_tx_hash,
    await loadPayload(deps.quotes, row.quote_id),
  );
  if (!refundTxHash) return;
  await deps.transactions.transition({
    id: row.id,
    from: "REFUND_PENDING",
    to: "REFUNDED",
    payload: { refundTxHash },
  });
  logger.info({ refundTxHash }, "transfer refunded on the parent chain");
}

/** Keeper jobs for cctp-path transfers: forward (leg 2), confirm arrival, refund. */
export function cctpKeeperJobs(deps: KeeperJobDeps): Job[] {
  return [
    perTransactionJob({
      ...scope(deps),
      name: "forward-cctp-transfers",
      statuses: ["PROVIDER_PROCESSING"],
      handle: (row, logger) => forwardOrExpire(deps, row, logger),
    }),
    perTransactionJob({
      ...scope(deps),
      name: "confirm-cctp-arrivals",
      statuses: ["DESTINATION_SUBMITTED"],
      handle: (row) => confirmArrival(deps, row),
    }),
    perTransactionJob({
      ...scope(deps),
      name: "refund-cctp-transfers",
      statuses: ["REFUND_PENDING"],
      handle: (row, logger) => refund(deps, row, logger),
    }),
  ];
}
