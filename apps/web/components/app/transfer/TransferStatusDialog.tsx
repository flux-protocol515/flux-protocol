"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { TransactionView } from "@flux/domain";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { SummaryList } from "@/components/ui/SummaryList";
import { api } from "@/lib/api";
import { TRANSFER } from "@/lib/content/app";
import { statusView } from "@/lib/purchase-status";
import { STOCKS } from "@/lib/content/stocks";
import { ACTIVITY_HREF } from "@/lib/content/navigation";
import { STATUS_HELP, TRANSFER_STATUS_VIEW } from "@/lib/transfer-status";
import { useTransactionDetail } from "../activity/useTransactionDetail";
import { useNetwork } from "../NetworkProvider";
import { SettledAmount } from "../stocks/SettledAmount";
import { TransactionHashLink } from "../TransactionHashLink";
import type { ExecutionState, SubmittedTransfer } from "./useTransferExecution";
import styles from "./TransferStatusDialog.module.css";

function TransferSuccessDialog({
  transfer,
  transaction,
  onClose,
}: {
  transfer: SubmittedTransfer;
  transaction: TransactionView;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId} className={styles.title}>
        {transaction.settledAsset ? STOCKS.completedTitle : "Transfer completed"}
      </h2>
      <p className={styles.message}>Your funds are confirmed on the destination chain.</p>
      <SummaryList
        items={[
          ...(transaction.settledAsset
            ? [{ label: STOCKS.received, value: <SettledAmount transaction={transaction} /> }]
            : []),
          {
            label: "Source transaction",
            value: <TransactionHashLink chain={transfer.sourceChain} hash={transfer.sourceTxHash} />,
          },
          {
            label: "Destination transaction",
            value: transaction.destinationTxHash ? (
              <TransactionHashLink chain={transfer.destinationChain} hash={transaction.destinationTxHash} />
            ) : undefined,
          },
        ]}
      />
      <div className={styles.actions}>
        <Button variant="ghost" onClick={() => dialog.current?.close()}>
          Close
        </Button>
        <ButtonLink href={`${ACTIVITY_HREF}/${transfer.transactionId}`} onClick={onClose}>
          View transfer details
        </ButtonLink>
      </div>
    </dialog>
  );
}

/** Track the current submission inline and open the dialog only after settlement. */
export function SubmittedTransferStatus({
  transfer,
}: {
  transfer: Extract<ExecutionState, { step: "submitted" }>;
}) {
  const [dismissed, setDismissed] = useState(false);
  const [recorded, setRecorded] = useState(transfer.sourceRecorded);
  const [recording, setRecording] = useState(false);
  const state = useTransactionDetail(transfer.transactionId, true);
  const transaction = state.status === "ready" ? state.detail.transaction : undefined;
  const trackingReady = recorded || Boolean(transaction?.sourceTxHash);
  const status = transaction?.sourceTxHash ? transaction.status : "SOURCE_SUBMITTED";
  const { network } = useNetwork();
  const view =
    transaction && status === transaction.status
      ? statusView(transaction, network)
      : TRANSFER_STATUS_VIEW[status];
  const completed = status === "COMPLETED";
  const message = !trackingReady
    ? "Your transaction is on-chain, but live status sync failed. Click Retry tracking to link it."
    : (STATUS_HELP[status] ??
      (state.status === "failed" ? "The latest status is temporarily unavailable." : undefined));

  async function retryTracking() {
    setRecording(true);
    try {
      await api.submitSource(transfer.transactionId, transfer.sourceTxHash);
      setRecorded(true);
    } catch {
      setRecorded(false);
    } finally {
      setRecording(false);
    }
  }

  return (
    <>
      <Notice
        tone={trackingReady ? view.tone : "warning"}
        title={trackingReady ? view.label : "Syncing transaction"}
      >
        {message && <p>{message}</p>}
        <p>
          Source transaction <TransactionHashLink chain={transfer.sourceChain} hash={transfer.sourceTxHash} />
        </p>
        {trackingReady ? (
          <ButtonLink href={`${ACTIVITY_HREF}/${transfer.transactionId}`} variant="secondary">
            {TRANSFER.trackTransfer}
          </ButtonLink>
        ) : (
          <Button variant="secondary" disabled={recording} onClick={() => void retryTracking()}>
            {recording ? "Retrying tracking" : "Retry tracking"}
          </Button>
        )}
      </Notice>
      {completed && transaction && !dismissed && (
        <TransferSuccessDialog
          transfer={transfer}
          transaction={transaction}
          onClose={() => setDismissed(true)}
        />
      )}
    </>
  );
}
