import type { TransactionStatus } from "@flux/domain";
import type { TransactionRow } from "@flux/db";
import type { Logger } from "pino";
import { loadReversePayload } from "../keeper/payload";
import type { ReverseTransfer } from "../keeper/reverse-delivery";
import { mintOnSui } from "../keeper/reverse-mint";
import { refundReverseTransfer } from "../keeper/reverse-refund";
import { relayReverseTransfer, type ReverseRelay } from "../keeper/reverse-relay";
import { hasElapsed, REVERSE_STEP_ALERT_MS, SUI_MINT_TIMEOUT_MS } from "../keeper/timeouts";
import { forwardedHex } from "./forward-record";
import type { KeeperJobDeps } from "./types";

// Steps of a Robinhood to Sui transfer, one per status. Every step can run again safely.

type Change = { to: TransactionStatus; payload: Record<string, string> };

async function loadTransfer(deps: KeeperJobDeps, row: TransactionRow): Promise<ReverseTransfer> {
  if (!row.source_tx_hash) throw new Error("Transaction has no source hash");
  const payload = await loadReversePayload(deps.quotes, row.quote_id);
  return { sourceTxHash: row.source_tx_hash, createdAt: row.created_at, payload };
}

async function move({ transactions }: KeeperJobDeps, row: TransactionRow, change: Change, logger: Logger) {
  await transactions.transition({ id: row.id, from: row.status, ...change });
  if (change.to === "MANUAL_REVIEW")
    logger.error({ alert: "MANUAL_REVIEW", ...change.payload }, "transfer needs an operator");
  else logger.info({ status: change.to, ...change.payload }, "reverse transfer moved on");
}

const review = (errorCode: string): Change => ({ to: "MANUAL_REVIEW", payload: { errorCode } });

function alertWhenSlow(row: TransactionRow, logger: Logger) {
  if (hasElapsed(row.updated_at, REVERSE_STEP_ALERT_MS))
    logger.error({ alert: "TRANSFER_SLOW", status: row.status }, "reverse transfer is taking too long");
}

const isRefundOpen = ({ payload }: ReverseTransfer) =>
  BigInt(Math.floor(Date.now() / 1000)) >= payload.terms.refundAfter;

function afterRelay(relay: Exclude<ReverseRelay, { state: "waiting" }>): Change {
  if (relay.state === "failed") return review(relay.code);
  // The contract only refunds after the window, so this is the user's own refund seen late.
  if (relay.state === "refunded") return { to: "REFUND_PENDING", payload: { errorCode: "FORWARD_EXPIRED" } };
  return { to: "DESTINATION_SUBMITTED", payload: { forwardTxHash: relay.forwardTxHash } };
}

/** PROVIDER_PROCESSING: mint the USDG on the parent chain, swap it and burn the USDC to Sui. */
export async function forwardReverse(deps: KeeperJobDeps, row: TransactionRow, logger: Logger) {
  const transfer = await loadTransfer(deps, row);
  if (isRefundOpen(transfer)) {
    await move(deps, row, { to: "REFUND_PENDING", payload: { errorCode: "FORWARD_EXPIRED" } }, logger);
    return;
  }
  const relay = await relayReverseTransfer(deps.keeper, transfer, logger);
  if (relay.state === "waiting") alertWhenSlow(row, logger);
  else await move(deps, row, afterRelay(relay), logger);
}

/** DESTINATION_SUBMITTED: mint the USDC on Sui, then close the transfer with that mint. */
export async function confirmReverseMint(deps: KeeperJobDeps, row: TransactionRow, logger: Logger) {
  const { payload } = await loadTransfer(deps, row);
  const forwardTxHash = await forwardedHex(deps.events, row.id, "forwardTxHash");
  const mint = await mintOnSui(deps.keeper, forwardTxHash, payload);
  if (mint.state === "minted") {
    await move(deps, row, { to: "COMPLETED", payload: { destinationTxHash: mint.digest } }, logger);
    return;
  }
  if (mint.state === "no_signer")
    logger.error(
      { alert: "SUI_KEEPER_KEY_MISSING" },
      "USDC is ready but no Sui key is configured to mint it",
    );
  if (hasElapsed(row.updated_at, SUI_MINT_TIMEOUT_MS))
    await move(deps, row, review("SUI_MINT_TIMEOUT"), logger);
  else alertWhenSlow(row, logger);
}

/** REFUND_PENDING: return the USDG to the sender's address on the parent chain. */
export async function refundReverse(deps: KeeperJobDeps, row: TransactionRow, logger: Logger) {
  const refund = await refundReverseTransfer(deps.keeper, await loadTransfer(deps, row), logger);
  if (refund.state === "waiting") alertWhenSlow(row, logger);
  else if (refund.state === "failed") await move(deps, row, review(refund.code), logger);
  else await move(deps, row, { to: "REFUNDED", payload: { refundTxHash: refund.refundTxHash } }, logger);
}
