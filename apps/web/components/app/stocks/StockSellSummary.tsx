import { fromBaseUnits, type QuoteView, type StockView } from "@flux/domain";
import { SummaryList } from "@/components/ui/SummaryList";
import { TRANSFER } from "@/lib/content/app";
import { STOCK_SUMMARY } from "@/lib/content/stocks";
import { expiryLabel, routeLabel } from "../transfer/TransferSummary";
import type { QuoteExpiry } from "../transfer/useQuoteExpiry";

const USDC_DECIMALS = 6;

type StockSellSummaryProps = { stock: StockView; amount: string; quote?: QuoteView; expiry: QuoteExpiry };

export function StockSellSummary({ stock, amount, quote, expiry }: StockSellSummaryProps) {
  const usdc = (units: string | null | undefined) =>
    units ? `${fromBaseUnits(units, USDC_DECIMALS)} USDC` : undefined;
  const networkFee = quote?.fees?.find((item) => item.type === "network")?.amount;
  const seconds = quote?.estimatedDurationSeconds;

  return (
    <SummaryList
      items={[
        { label: "You sell", value: amount ? `${amount} ${stock.symbol}` : undefined },
        {
          label: STOCK_SUMMARY.receive,
          value: usdc(quote?.expectedOutput),
          placeholder: TRANSFER.summaryPlaceholder,
        },
        {
          label: "Minimum received (guaranteed)",
          value: usdc(quote?.minimumOutput),
          placeholder: TRANSFER.summaryPlaceholder,
        },
        {
          label: STOCK_SUMMARY.reference,
          value: quote?.referencePriceUsd ? `$${quote.referencePriceUsd}` : undefined,
          placeholder: TRANSFER.summaryPlaceholder,
        },
        {
          label: STOCK_SUMMARY.network,
          value: usdc(networkFee),
          placeholder: TRANSFER.summaryPlaceholder,
        },
        {
          label: STOCK_SUMMARY.time,
          value: seconds ? `About ${Math.max(1, Math.round(seconds / 60))} min` : undefined,
          placeholder: TRANSFER.summaryPlaceholder,
        },
        {
          label: STOCK_SUMMARY.expires,
          value: quote && expiryLabel(expiry.remainingSeconds, expiry.expired),
          placeholder: TRANSFER.summaryPlaceholder,
        },
        {
          label: STOCK_SUMMARY.route,
          value: quote && routeLabel(quote),
          placeholder: TRANSFER.summaryPlaceholder,
        },
      ]}
    />
  );
}
