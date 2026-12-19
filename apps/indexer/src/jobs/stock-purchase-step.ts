import type { TransactionRow } from "@flux/db";
import type { StockPurchase } from "@flux/providers";
import type { Logger } from "pino";
import type { Hash } from "viem";
import { completePurchase } from "../keeper/stock-purchase";
import { hasElapsed, PURCHASE_ALERT_MS } from "../keeper/timeouts";
import type { KeeperJobDeps } from "./types";

type ArrivedPurchase = { row: TransactionRow; purchase: StockPurchase; arrivalTxHash: Hash };

/** Last step of a stock purchase. The transfer completes with the stock, or with USDG as fallback. */
export async function settlePurchase(
  deps: KeeperJobDeps,
  { row, purchase, arrivalTxHash }: ArrivedPurchase,
  logger: Logger,
) {
  const result = await completePurchase(deps.keeper, purchase, arrivalTxHash);
  if (result.state === "waiting") {
    if (hasElapsed(row.updated_at, PURCHASE_ALERT_MS))
      logger.error({ alert: "PURCHASE_STUCK", receiver: purchase.receiver }, "USDG is still waiting");
    return;
  }
  const { txHash, asset, amount } = result.settlement;
  await deps.transactions.transition({
    id: row.id,
    from: "DESTINATION_SUBMITTED",
    to: "COMPLETED",
    payload: { destinationTxHash: txHash, settledAsset: asset, settledAmount: amount.toString() },
  });
  logger.info({ destinationTxHash: txHash, settledAsset: asset }, "stock purchase settled");
}
