import { forwarderAbi, forwarderFactoryCall, type StoredCctpPathPayload } from "@flux/providers";
import type { Hash } from "viem";
import { sendFactoryCall } from "./factory";
import type { Keeper } from "./keeper";
import { waitForSuccess } from "./receipts";
import { ensureMinted } from "./relay";

/**
 * Returns the funds to the refund address fixed in the terms (the recipient's own address on
 * the parent chain). Only possible after `refundAfter`. Returns null while nothing is minted yet.
 */
export async function refundTransfer(
  keeper: Keeper,
  sourceTxHash: string,
  payload: StoredCctpPathPayload,
): Promise<Hash | null> {
  if (!(await ensureMinted(keeper, sourceTxHash, payload))) return null;
  await sendFactoryCall(keeper, forwarderFactoryCall(keeper, "deploy", payload.terms), "deploy");
  const refundHash = await keeper.wallet.writeContract({
    address: payload.forwarder,
    abi: forwarderAbi,
    functionName: "refund",
  });
  return waitForSuccess(keeper, refundHash, "refund");
}
