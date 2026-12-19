import type { ChainId } from "@flux/domain";

/** A failure whose message is already written for the user. The transfer did not go out. */
export class TransferError extends Error {
  override name = "TransferError";
}

/** The wallet may have sent the transaction, but no confirmation came back. */
export class UncertainSubmissionError extends Error {
  override name = "UncertainSubmissionError";

  constructor(
    readonly sourceChain: ChainId,
    readonly sourceTxHash?: string,
  ) {
    super("The transaction may have been sent");
  }
}

const REJECTION_CODES: readonly unknown[] = [4001, "ACTION_REJECTED"];
const REJECTION_TEXT =
  /\b(user|you|you've|you have) (rejected|denied|cancell?ed)\b|\b(rejected|denied|cancell?ed) (from|by) (the )?user\b/i;

/** True only when the wallet clearly says that the user declined. Wallet libraries nest the cause. */
export function isUserRejection(error: unknown): boolean {
  if (!(error instanceof Object)) return false;
  const { code, message, cause } = error as { code?: unknown; message?: unknown; cause?: unknown };
  if (REJECTION_CODES.includes(code)) return true;
  if (typeof message === "string" && REJECTION_TEXT.test(message)) return true;
  return isUserRejection(cause);
}
