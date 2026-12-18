// FLUX transaction state machine. Every status change must go through
// assertTransition so invalid transitions are rejected in one place.
export const HAPPY_PATH_STATUSES = [
  "CREATED",
  "QUOTE_READY",
  "AWAITING_USER_SIGNATURE",
  "SOURCE_SUBMITTED",
  "SOURCE_CONFIRMED",
  "PROVIDER_PROCESSING",
  "DESTINATION_SUBMITTED",
  "COMPLETED",
] as const;

export const FAILURE_STATUSES = [
  "QUOTE_EXPIRED",
  "USER_REJECTED",
  "SOURCE_FAILED",
  "PROVIDER_FAILED",
  "DESTINATION_FAILED",
  "REFUND_PENDING",
  "REFUNDED",
  "MANUAL_REVIEW",
] as const;

export const TRANSACTION_STATUSES = [...HAPPY_PATH_STATUSES, ...FAILURE_STATUSES] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

const TRANSITIONS: Record<TransactionStatus, readonly TransactionStatus[]> = {
  CREATED: ["QUOTE_READY", "MANUAL_REVIEW"],
  QUOTE_READY: ["AWAITING_USER_SIGNATURE", "QUOTE_EXPIRED"],
  AWAITING_USER_SIGNATURE: ["SOURCE_SUBMITTED", "USER_REJECTED", "QUOTE_EXPIRED"],
  SOURCE_SUBMITTED: ["SOURCE_CONFIRMED", "SOURCE_FAILED", "MANUAL_REVIEW"],
  SOURCE_CONFIRMED: ["PROVIDER_PROCESSING", "PROVIDER_FAILED", "MANUAL_REVIEW"],
  PROVIDER_PROCESSING: ["DESTINATION_SUBMITTED", "PROVIDER_FAILED", "REFUND_PENDING", "MANUAL_REVIEW"],
  DESTINATION_SUBMITTED: ["COMPLETED", "DESTINATION_FAILED", "MANUAL_REVIEW"],
  COMPLETED: [],
  QUOTE_EXPIRED: [],
  USER_REJECTED: [],
  SOURCE_FAILED: [],
  PROVIDER_FAILED: ["REFUND_PENDING", "MANUAL_REVIEW"],
  DESTINATION_FAILED: ["REFUND_PENDING", "MANUAL_REVIEW"],
  REFUND_PENDING: ["REFUNDED", "MANUAL_REVIEW"],
  REFUNDED: [],
  MANUAL_REVIEW: ["COMPLETED", "REFUND_PENDING", "REFUNDED"],
};

export function allowedTransitions(from: TransactionStatus): readonly TransactionStatus[] {
  return TRANSITIONS[from];
}

export function canTransition(from: TransactionStatus, to: TransactionStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isTerminalStatus(status: TransactionStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export class InvalidTransitionError extends Error {
  constructor(
    readonly from: TransactionStatus,
    readonly to: TransactionStatus,
  ) {
    super(`Invalid status transition: ${from} -> ${to}`);
    this.name = "InvalidTransitionError";
  }
}

export function assertTransition(from: TransactionStatus, to: TransactionStatus): void {
  if (!canTransition(from, to)) throw new InvalidTransitionError(from, to);
}

export const ACTIVE_STATUSES: readonly TransactionStatus[] = TRANSACTION_STATUSES.filter(
  (status) => !isTerminalStatus(status),
);
