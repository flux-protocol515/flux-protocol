"use client";
import { Notice } from "@/components/ui/Notice";
import { TRANSFER } from "@/lib/content/app";
import { SubmittedTransferStatus } from "./TransferStatusDialog";
import { UncertainTransferNotice } from "./UncertainTransferNotice";
import type { ExecutionState } from "./useTransferExecution";

/** What happened after the last action: sent, failed, expired, or not offered. */
export function ExecutionNotice({
  state,
  unavailable,
  quoteExpired,
}: {
  state: ExecutionState;
  unavailable: boolean;
  quoteExpired: boolean;
}) {
  if (state.step === "submitted")
    return <SubmittedTransferStatus key={state.transactionId} transfer={state} />;
  if (state.step === "uncertain") return <UncertainTransferNotice {...state} />;
  if (state.step === "failed") return <Notice tone="danger" title={state.message} live />;
  if (state.step === "quoted" && quoteExpired)
    return <Notice tone="warning" title={TRANSFER.quoteExpired} live />;
  if (unavailable)
    return (
      <Notice tone="warning" title={TRANSFER.unavailable.title} live>
        {TRANSFER.unavailable.body}
      </Notice>
    );
  return null;
}
