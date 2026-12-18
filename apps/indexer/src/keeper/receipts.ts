import type { Hash } from "viem";
import type { Keeper } from "./keeper";

export async function waitForSuccess(keeper: Keeper, hash: Hash, what: string): Promise<Hash> {
  const receipt = await keeper.parentChain.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${what} reverted: ${hash}`);
  return hash;
}
