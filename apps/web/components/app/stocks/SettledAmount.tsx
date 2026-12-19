"use client";
import { DEPLOYMENTS, fromBaseUnits, type TransactionView } from "@flux/domain";
import { STOCKS } from "@/lib/content/stocks";
import { toShares } from "@/lib/shares";
import { useNetwork } from "../NetworkProvider";
import { useStocks } from "./useStocks";

const USDG_DECIMALS = 6;

/** What a purchase ended with: shares, or USDG when the stock could not be bought in time. */
export function SettledAmount({ transaction }: { transaction: TransactionView }) {
  const { network } = useNetwork();
  const asset = transaction.settledAsset?.toLowerCase();
  const isUsdg = asset === DEPLOYMENTS[network].robinhood.usdg.toLowerCase();
  const { data: stocks } = useStocks(Boolean(asset) && !isUsdg);
  if (!asset || !transaction.settledAmount) return null;
  if (isUsdg) return `${fromBaseUnits(transaction.settledAmount, USDG_DECIMALS)} ${STOCKS.fallbackReceived}`;
  const stock = stocks?.find(({ tokenAddress }) => tokenAddress === asset);
  return stock ? `${toShares(transaction.settledAmount, stock)} ${stock.symbol}` : null;
}
