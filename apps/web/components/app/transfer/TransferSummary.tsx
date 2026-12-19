import { fromBaseUnits, type AssetView, type QuoteView } from "@flux/domain";
import { SummaryList } from "@/components/ui/SummaryList";
import { TRANSFER } from "@/lib/content/app";

type TransferSummaryProps = {
  amount: string;
  source: Pick<AssetView, "symbol" | "decimals">;
  destination?: Pick<AssetView, "symbol" | "decimals">;
  quote?: QuoteView;
  remainingSeconds?: number;
  expired?: boolean;
};

export function routeLabel(quote: QuoteView): string {
  const providers = quote.routeSteps.flatMap((step) => (step.provider ? [step.provider] : []));
  return [...new Set(providers)].join(" + ");
}

function tokenLabel(
  raw: string | null | undefined,
  destination: TransferSummaryProps["destination"],
): string | undefined {
  if (!raw || !destination) return undefined;
  return `${fromBaseUnits(raw, destination.decimals)} ${destination.symbol}`;
}

/** Fees are taken from what arrives, so they are shown in the destination asset. */
function feeLabel(amount: string, destination: TransferSummaryProps["destination"]): string | undefined {
  return BigInt(amount) === 0n ? TRANSFER.freeFee : tokenLabel(amount, destination);
}

/** One row per fee, so the gas paid for the user is not mixed with what the bridge takes. */
function feeItems(quote: QuoteView | undefined, destination: TransferSummaryProps["destination"]) {
  const placeholder = TRANSFER.summaryPlaceholder;
  if (quote?.fees?.length)
    return quote.fees.map(({ type, amount }) => ({
      label: TRANSFER.fees[type],
      value: feeLabel(amount, destination),
      placeholder,
    }));
  const total = quote?.estimatedFee;
  return [
    { label: TRANSFER.fees.total, value: total ? feeLabel(total, destination) : undefined, placeholder },
  ];
}

export function expiryLabel(
  remainingSeconds: number | undefined,
  expired: boolean | undefined,
): string | undefined {
  if (expired) return "Expired";
  if (remainingSeconds === undefined) return undefined;
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, "0")}s` : `${secs}s`;
}

/** Cost breakdown. Rows stay on their placeholder until a real quote arrives. */
export function TransferSummary({
  amount,
  source,
  destination,
  quote,
  remainingSeconds,
  expired,
}: TransferSummaryProps) {
  const placeholder = TRANSFER.summaryPlaceholder;
  const minutes =
    quote?.estimatedDurationSeconds && Math.max(1, Math.round(quote.estimatedDurationSeconds / 60));
  return (
    <SummaryList
      items={[
        { label: "You send", value: amount ? `${amount} ${source.symbol}` : undefined },
        {
          label: "You receive (estimated)",
          value: tokenLabel(quote?.expectedOutput, destination),
          placeholder,
        },
        {
          label: "Minimum received (guaranteed)",
          value: tokenLabel(quote?.minimumOutput, destination),
          placeholder,
        },
        ...feeItems(quote, destination),
        { label: "Estimated time", value: minutes ? `About ${minutes} min` : undefined, placeholder },
        { label: "Quote expires", value: quote && expiryLabel(remainingSeconds, expired), placeholder },
        { label: "Route", value: quote && routeLabel(quote), placeholder },
      ]}
    />
  );
}
