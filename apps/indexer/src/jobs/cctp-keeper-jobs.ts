import type { TransactionRow } from "@flux/db";
import { CCTP_PATH_PROVIDER_ID } from "@flux/providers";
import type { Logger } from "pino";
import { findArrival } from "../keeper/arrival";
import { isReverseQuote, loadPayload, loadPurchase } from "../keeper/payload";
import { refundTransfer } from "../keeper/refund";
import { relayTransfer } from "../keeper/relay";
import { ARRIVAL_TIMEOUT_MS, hasElapsed } from "../keeper/timeouts";
import { perTransactionJob } from "./per-transaction-job";
import { forwardedHex } from "./forward-record";
import { settlePurchase } from "./stock-purchase-step";
import { confirmReverseMint, forwardReverse, refundReverse } from "./reverse-transfer-steps";
import type { Job, KeeperJobDeps } from "./types";

/**
 * Transfers waiting for a step are looked at on every run, so one run must fit all of them:
 * a transfer left out could miss the deadline of its USDG mint.
 */
const BATCH_SIZE = 500;

const scope = (deps: KeeperJobDeps) => ({
  transactions: deps.transactions,
  providerId: CCTP_PATH_PROVIDER_ID,
  batchSize: BATCH_SIZE,
});

async function forwardOrExpire(deps: KeeperJobDeps, row: TransactionRow, logger: Logger) {
  if (!row.source_tx_hash) return;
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

async function confirmArrival(deps: KeeperJobDeps, row: TransactionRow, logger: Logger) {
  const arrival = await findArrival(
    deps.keeper,
    await forwardedHex(deps.events, row.id, "pathReceipt"),
    row.updated_at,
  );
  const change = { id: row.id, from: "DESTINATION_SUBMITTED" } as const;
  const purchase = arrival.state === "arrived" ? await loadPurchase(deps.quotes, row.quote_id) : null;
  if (arrival.state === "arrived" && purchase) {
    await settlePurchase(deps, { row, purchase, arrivalTxHash: arrival.txHash }, logger);
    return;
  }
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
  if (!row.source_tx_hash) return;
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

type Step = (deps: KeeperJobDeps, row: TransactionRow, logger: Logger) => Promise<void>;

/** Both directions share the statuses; the accepted quote tells which way a transfer goes. */
const byDirection =
  (deps: KeeperJobDeps, steps: { forward: Step; reverse: Step }) =>
  async (row: TransactionRow, logger: Logger) => {
    const step = (await isReverseQuote(deps.quotes, row.quote_id)) ? steps.reverse : steps.forward;
    await step(deps, row, logger);
  };

/** Keeper jobs for cctp-path transfers: forward on the parent chain, confirm or mint, refund. */
export function cctpKeeperJobs(deps: KeeperJobDeps): Job[] {
  return [
    perTransactionJob({
      ...scope(deps),
      name: "forward-cctp-transfers",
      statuses: ["PROVIDER_PROCESSING"],
      handle: byDirection(deps, { forward: forwardOrExpire, reverse: forwardReverse }),
    }),
    perTransactionJob({
      ...scope(deps),
      name: "confirm-cctp-arrivals",
      statuses: ["DESTINATION_SUBMITTED"],
      handle: byDirection(deps, { forward: confirmArrival, reverse: confirmReverseMint }),
    }),
    perTransactionJob({
      ...scope(deps),
      name: "refund-cctp-transfers",
      statuses: ["REFUND_PENDING"],
      handle: byDirection(deps, { forward: refund, reverse: refundReverse }),
    }),
  ];
}
