import { SummaryList } from "@/components/ui/SummaryList";
import { TRANSFER } from "@/lib/content/app";

/** Cost breakdown. Values stay empty until a verified provider returns a real quote. */
export function TransferSummary({ amount }: { amount: string }) {
  const sending = amount ? `${amount} ${TRANSFER.asset.symbol}` : undefined;
  const placeholder = TRANSFER.summaryPlaceholder;
  return (
    <SummaryList
      items={[
        { label: "You send", value: sending },
        { label: "You receive (estimated)", placeholder },
        { label: "Fees", placeholder },
        { label: "Estimated time", placeholder },
        { label: "Route", placeholder },
      ]}
    />
  );
}
