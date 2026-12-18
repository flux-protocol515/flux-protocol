import { forwarderAbi, forwarderFactoryAbi, type CctpPathPayload } from "@flux/providers";
import type { Hash } from "viem";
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
  payload: CctpPathPayload,
): Promise<Hash | null> {
  if (!(await ensureMinted(keeper, sourceTxHash, payload))) return null;
  const deployHash = await keeper.wallet.writeContract({
    address: keeper.forwarderFactory,
    abi: forwarderFactoryAbi,
    functionName: "deploy",
    args: [payload.terms],
  });
  await waitForSuccess(keeper, deployHash, "deploy");
  const refundHash = await keeper.wallet.writeContract({
    address: payload.forwarder,
    abi: forwarderAbi,
    functionName: "refund",
  });
  return waitForSuccess(keeper, refundHash, "refund");
}
