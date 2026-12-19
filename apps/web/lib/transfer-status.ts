import type { TransactionStatus } from "@flux/domain";
import type { Tone } from "@/components/ui/tone";

/**
 * Maps technical transaction states onto the five stages a user sees
 * (Quote, Sign, Sent, Bridging, Arrived) plus a plain-language label.
 */
export type TransferStatusView = { stage: number; label: string; tone: Tone };

export const TRANSFER_STATUS_VIEW: Record<TransactionStatus, TransferStatusView> = {
  CREATED: { stage: 0, label: "Preparing", tone: "neutral" },
  QUOTE_READY: { stage: 0, label: "Quote ready", tone: "info" },
  AWAITING_USER_SIGNATURE: { stage: 1, label: "Waiting for your signature", tone: "info" },
  SOURCE_SUBMITTED: { stage: 2, label: "Submitted", tone: "info" },
  SOURCE_CONFIRMED: { stage: 2, label: "Confirmed on source chain", tone: "info" },
  PROVIDER_PROCESSING: { stage: 3, label: "Bridging", tone: "info" },
  DESTINATION_SUBMITTED: { stage: 4, label: "Arriving", tone: "info" },
  COMPLETED: { stage: 5, label: "Arrived", tone: "success" },
  QUOTE_EXPIRED: { stage: 0, label: "Quote expired", tone: "warning" },
  USER_REJECTED: { stage: 1, label: "Cancelled in wallet", tone: "neutral" },
  SOURCE_FAILED: { stage: 2, label: "Source transaction failed", tone: "danger" },
  PROVIDER_FAILED: { stage: 3, label: "Bridge failed", tone: "danger" },
  DESTINATION_FAILED: { stage: 4, label: "Delivery failed", tone: "danger" },
  REFUND_PENDING: { stage: 3, label: "Refund in progress", tone: "warning" },
  REFUNDED: { stage: 3, label: "Refunded", tone: "neutral" },
  MANUAL_REVIEW: { stage: 3, label: "Under review", tone: "warning" },
};

/** One example per user-facing outcome, used by the status guide. */
export const STATUS_GUIDE: readonly { status: TransactionStatus; meaning: string }[] = [
  { status: "AWAITING_USER_SIGNATURE", meaning: "Open your wallet and approve the transaction." },
  { status: "PROVIDER_PROCESSING", meaning: "Funds are moving between chains. No action needed." },
  { status: "COMPLETED", meaning: "Funds are confirmed on the destination chain." },
  { status: "REFUND_PENDING", meaning: "The route failed and your funds are being returned." },
  { status: "MANUAL_REVIEW", meaning: "We are checking this transfer. Keep the support reference." },
];

/** What a user should know or do when a transfer stops on this status. */
export const STATUS_HELP: Partial<Record<TransactionStatus, string>> = {
  QUOTE_EXPIRED: "The transaction was never signed, so nothing was sent. Start a new transfer.",
  USER_REJECTED: "You cancelled in your wallet. Nothing was sent.",
  SOURCE_FAILED: "The transaction failed on the source chain.",
  PROVIDER_FAILED: "The bridge could not complete. Your funds will be returned.",
  DESTINATION_FAILED: "Delivery on the destination chain failed. Check the transfer details for updates.",
  REFUND_PENDING: "Your USDC is being returned to the recipient address on Ethereum.",
  REFUNDED: "Your USDC was returned to the recipient address on Ethereum.",
  MANUAL_REVIEW: "We are checking this transfer. Share the transfer ID if you contact support.",
};
