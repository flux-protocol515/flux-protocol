"use client";
import type { TransactionEventView, TransactionView } from "@flux/domain";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { StepList } from "@/components/ui/StepList";
import { SummaryList, type SummaryItem } from "@/components/ui/SummaryList";
import { TRANSACTION_DETAIL, TRANSFER_GUIDE } from "@/lib/content/app";
import { ACTIVITY_HREF } from "@/lib/content/navigation";
import { explorerTxUrl } from "@/lib/explorer";
import { shortAddress } from "@/lib/sui";
import { STATUS_HELP, TRANSFER_STATUS_VIEW } from "@/lib/transfer-status";
import { useTransactionDetail } from "./useTransactionDetail";
import styles from "./TransactionDetail.module.css";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "medium" });
const formatDate = (iso: string) => dateFormat.format(new Date(iso));

function txLink(hash: string | null, href: (hash: string) => string | undefined) {
  if (!hash) return undefined;
  const url = href(hash);
  if (!url) return <span className={styles.mono}>{shortAddress(hash)}</span>;
  return (
    <a className={styles.link} href={url} target="_blank" rel="noreferrer">
      {shortAddress(hash)}
    </a>
  );
}

function detailItems(transaction: TransactionView): SummaryItem[] {
  const pending = TRANSACTION_DETAIL.pending;
  return [
    { label: "Transfer ID", value: <span className={styles.mono}>{transaction.id}</span> },
    { label: "From (Sui)", value: shortAddress(transaction.sender) },
    { label: "To (Robinhood Chain)", value: shortAddress(transaction.recipient) },
    {
      label: "Sui transaction",
      value: txLink(transaction.sourceTxHash, explorerTxUrl.sui),
      placeholder: pending,
    },
    {
      label: "Robinhood transaction",
      value: txLink(transaction.destinationTxHash, explorerTxUrl.robinhood),
      placeholder: pending,
    },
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
  const view = TRANSFER_STATUS_VIEW[transaction.status];
  const help = STATUS_HELP[transaction.status];
  const needsSupport = SUPPORT_STATUSES.has(transaction.status);
  return (
    <Panel eyebrow={TRANSACTION_DETAIL.eyebrow} title={view.label}>
      <div className={styles.body}>
        <StepList steps={TRANSFER_GUIDE.steps} current={view.stage} />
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
