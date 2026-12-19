import { fromBaseUnits, type QuoteView, type StockView } from "@flux/domain";
import { SummaryList } from "@/components/ui/SummaryList";
import { TRANSFER } from "@/lib/content/app";
import { STOCK_SUMMARY } from "@/lib/content/stocks";
import { pricePerShare, toShares } from "@/lib/shares";
import { expiryLabel, routeLabel } from "../transfer/TransferSummary";
import type { QuoteExpiry } from "../transfer/useQuoteExpiry";

const USDC_DECIMALS = 6;

type StockSummaryProps = { stock: StockView; amount: string; quote?: QuoteView; expiry: QuoteExpiry };

function quoteValues(stock: StockView, quote: QuoteView, expiry: QuoteExpiry) {
  const shares = (units: string | null) => (units ? `${toShares(units, stock)} ${stock.symbol}` : undefined);
  const fee = (type: "network" | "delivery") => {
    const amount = quote.fees?.find((item) => item.type === type)?.amount;
    return amount && `${fromBaseUnits(amount, USDC_DECIMALS)} USDC`;
  };
  const spent = BigInt(quote.inputAmount) - BigInt(quote.estimatedFee ?? 0);
  const seconds = quote.estimatedDurationSeconds;
  return {
    receive: shares(quote.expectedOutput),
    minimum: shares(quote.minimumOutput),
    price: pricePerShare(spent, quote.expectedOutput, stock) ?? undefined,
    reference: quote.referencePriceUsd ? `$${quote.referencePriceUsd}` : undefined,
    network: fee("network"),
    delivery: fee("delivery"),
    time: seconds ? `About ${Math.max(1, Math.round(seconds / 60))} min` : undefined,
    expires: expiryLabel(expiry.remainingSeconds, expiry.expired),
    route: routeLabel(quote),
  };
}

/** Cost of the purchase. Fees come out of the amount sent, so they are shown in dollars, not shares. */
export function StockSummary({ stock, amount, quote, expiry }: StockSummaryProps) {
  const values = quote ? quoteValues(stock, quote, expiry) : undefined;
  const keys = ["receive", "minimum", "price", "reference", "network", "delivery", "time", "expires", "route"] as const;
  return (
    <SummaryList
      items={[
        { label: STOCK_SUMMARY.send, value: amount ? `${amount} USDC` : undefined },
        ...keys.map((key) => ({
          label: STOCK_SUMMARY[key],
          value: values?.[key],
          placeholder: TRANSFER.summaryPlaceholder,
        })),
      ]}
    />
  );
}
