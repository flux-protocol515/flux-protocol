import type { TransactionEventsRepository } from "@flux/db";
import { isHex, type Hex } from "viem";

/** Reads a hash recorded on the event that moved the transfer to DESTINATION_SUBMITTED. */
export async function forwardedHex(
  events: TransactionEventsRepository,
  transactionId: string,
  field: "pathReceipt" | "forwardTxHash",
): Promise<Hex> {
  const forwarded = (await events.listByTransaction(transactionId)).find(
    (event) => event.new_status === "DESTINATION_SUBMITTED",
  );
  const payload: unknown = forwarded?.event_payload;
  const value = payload && typeof payload === "object" ? Reflect.get(payload, field) : null;
  if (!isHex(value)) throw new Error(`Forward event has no ${field}`);
  return value;
}
