import { DEPLOYMENTS, isEvmAddress, type Network, type TransactionView } from "@flux/domain";
import { STOCKS } from "./content/stocks";
import { TRANSFER_STATUS_VIEW, type TransferStatusView } from "./transfer-status";

type PurchaseFields = Pick<TransactionView, "status" | "destinationAsset" | "settledAsset">;

const isUsdg = (asset: string, network: Network) =>
  asset.toLowerCase() === DEPLOYMENTS[network].robinhood.usdg.toLowerCase();

/** On Robinhood Chain a transfer ends either in USDG or in a stock. */
export function isStockPurchase({ destinationAsset }: PurchaseFields, network: Network): boolean {
  return destinationAsset !== null && isEvmAddress(destinationAsset) && !isUsdg(destinationAsset, network);
}

/** Same stages as a transfer, with words that fit a purchase once the money has crossed. */
export function statusView(transaction: PurchaseFields, network: Network): TransferStatusView {
  const view = TRANSFER_STATUS_VIEW[transaction.status];
  if (!isStockPurchase(transaction, network)) return view;
  if (transaction.status === "DESTINATION_SUBMITTED") return { ...view, label: STOCKS.statusBuying };
  if (transaction.status !== "COMPLETED") return view;
  const fellBack = transaction.settledAsset !== null && isUsdg(transaction.settledAsset, network);
  return fellBack
    ? { ...view, label: STOCKS.statusFallback, tone: "warning" }
    : { ...view, label: STOCKS.statusReceived };
}
