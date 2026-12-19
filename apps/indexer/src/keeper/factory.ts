import type { FactoryCall } from "@flux/providers";
import { decodeAbiParameters, isAddressEqual, type Address, type Hash } from "viem";
import type { Keeper } from "./keeper";
import { waitForSuccess } from "./receipts";

/** Refuses to act unless the stored forwarder is exactly the one its terms derive. */
export async function assertPredicted(
  keeper: Keeper,
  predictCall: FactoryCall,
  forwarder: Address,
): Promise<void> {
  const { data } = await keeper.parentChain.call(predictCall);
  const [predicted] = decodeAbiParameters([{ type: "address" }], data ?? "0x");
  if (!isAddressEqual(predicted, forwarder)) throw new Error("Forwarder does not match its terms");
}

export async function sendFactoryCall(keeper: Keeper, call: FactoryCall, what: string): Promise<Hash> {
  return waitForSuccess(keeper, await keeper.wallet.sendTransaction(call), what);
}
