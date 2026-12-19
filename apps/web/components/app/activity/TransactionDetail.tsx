"use client";
import { CHAINS, isEvmAddress, type TransactionEventView, type TransactionView } from "@flux/domain";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { StepList } from "@/components/ui/StepList";
import { SummaryList, type SummaryItem } from "@/components/ui/SummaryList";
import { TRANSACTION_DETAIL, TRANSFER_GUIDE } from "@/lib/content/app";
import { isStockPurchase, statusView } from "@/lib/purchase-status";
import { PURCHASE_STEP, STOCKS } from "@/lib/content/stocks";
import { ACTIVITY_HREF } from "@/lib/content/navigation";
import { shortAddress } from "@/lib/sui";
import { STATUS_HELP, TRANSFER_STATUS_VIEW } from "@/lib/transfer-status";
import { useNetwork } from "../NetworkProvider";
import { SettledAmount } from "../stocks/SettledAmount";
import { TransactionHashLink } from "../TransactionHashLink";
import { useTransactionDetail } from "./useTransactionDetail";
import styles from "./TransactionDetail.module.css";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "medium" });
const formatDate = (iso: string) => dateFormat.format(new Date(iso));

function detailItems(transaction: TransactionView): SummaryItem[] {
  const pending = TRANSACTION_DETAIL.pending;
  const sourceChain = isEvmAddress(transaction.sender) ? "robinhood" : "sui";
  const destinationChain = sourceChain === "sui" ? "robinhood" : "sui";
  const sourceName = CHAINS.find((chain) => chain.id === sourceChain)?.name ?? sourceChain;
  const destinationName = CHAINS.find((chain) => chain.id === destinationChain)?.name ?? destinationChain;
  return [
    { label: "Transfer ID", value: <span className={styles.mono}>{transaction.id}</span> },
    { label: `From (${sourceName})`, value: shortAddress(transaction.sender) },
    { label: `To (${destinationName})`, value: shortAddress(transaction.recipient) },
    {
      label: `${sourceName} transaction`,
      value: transaction.sourceTxHash ? (
        <TransactionHashLink chain={sourceChain} hash={transaction.sourceTxHash} />
      ) : undefined,
      placeholder: pending,
    },
    {
      label: `${destinationName} transaction`,
      value: transaction.destinationTxHash ? (
        <TransactionHashLink chain={destinationChain} hash={transaction.destinationTxHash} />
      ) : undefined,
      placeholder: pending,
    },
    ...(transaction.settledAsset
      ? [{ label: STOCKS.received, value: <SettledAmount transaction={transaction} /> }]
      : []),
    { label: "Started", value: formatDate(transaction.createdAt) },
    { label: "Last update", value: formatDate(transaction.updatedAt) },
  ];
}

const SUPPORT_STATUSES = new Set([
  "SOURCE_FAILED",
  "PROVIDER_FAILED",
  "DESTINATION_FAILED",
  "REFUND_PENDING",
  "MANUAL_REVIEW",
]);

function Overview({ transaction }: { transaction: TransactionView }) {
  const { network } = useNetwork();
  const view = statusView(transaction, network);
  const steps = isStockPurchase(transaction, network)
    ? [...TRANSFER_GUIDE.steps.slice(0, -1), PURCHASE_STEP]
    : TRANSFER_GUIDE.steps;
  const help = STATUS_HELP[transaction.status];
  const needsSupport = SUPPORT_STATUSES.has(transaction.status);
  return (
    <Panel eyebrow={TRANSACTION_DETAIL.eyebrow} title={view.label}>
      <div className={styles.body}>
        <StepList steps={steps} current={view.stage} />
        {help && <Notice tone={view.tone} title={help} />}
        {needsSupport && (
          <Notice tone="info" title={`${TRANSACTION_DETAIL.supportLabel}: ${transaction.id}`}>
            {TRANSACTION_DETAIL.supportHint}
          </Notice>
        )}
        <SummaryList items={detailItems(transaction)} />
      </div>
    </Panel>
  );
}

function History({ events }: { events: TransactionEventView[] }) {
  return (
    <Panel title={TRANSACTION_DETAIL.historyTitle}>
      <ol className={styles.history}>
        {events.map((event) => (
          <li key={`${event.status}-${event.at}`} className={styles.event}>
            <span>{TRANSFER_STATUS_VIEW[event.status].label}</span>
            <time dateTime={event.at}>{formatDate(event.at)}</time>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

/** Live view of one transfer: stage, links to both chains, and its status history. */
export function TransactionDetail({ id }: { id: string }) {
  const state = useTransactionDetail(id);
  const back = (
    <ButtonLink href={ACTIVITY_HREF} variant="ghost">
      {TRANSACTION_DETAIL.back}
    </ButtonLink>
  );
  if (state.status === "loading") return back;
  if (state.status === "failed")
    return (
      <>
        <Notice tone="danger" title={TRANSACTION_DETAIL.notFound} />
        {back}
      </>
    );
  return (
    <>
      <Overview transaction={state.detail.transaction} />
      <History events={state.detail.events} />
      {back}
    </>
  );
}
