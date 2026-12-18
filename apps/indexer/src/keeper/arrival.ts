import { fetchPathTransfer, pathMessengerAbi } from "@flux/providers";
import { isAddressEqual, parseEventLogs, type Hash, type Hex } from "viem";
import type { Keeper } from "./keeper";

export type Arrival =
  { state: "pending" } | { state: "failed"; code: string } | { state: "arrived"; txHash: Hash };

/** Paxos's word is not enough: the mint must be on Robinhood Chain, for this very transfer. */
async function isMintedOnChain(keeper: Keeper, txHash: Hash, pathReceipt: Hex): Promise<boolean> {
  const { status, logs } = await keeper.robinhood.getTransactionReceipt({ hash: txHash });
  const mints = parseEventLogs({ abi: pathMessengerAbi, eventName: "CrossChainSendCompleted", logs });
  return (
    status === "success" &&
    mints.some(
      ({ address, args }) =>
        isAddressEqual(address, keeper.deployment.path.robinhoodMessenger) && args.receipt === pathReceipt,
    )
  );
}

/** Follows a PATH burn until its USDG is minted to the recipient on Robinhood Chain. */
export async function findArrival(keeper: Keeper, pathReceipt: Hex): Promise<Arrival> {
  const transfer = await fetchPathTransfer(keeper.deployment.path.apiUrl, pathReceipt);
  if (transfer.state !== "completed") return transfer;
  const minted = await isMintedOnChain(keeper, transfer.destinationTxHash, pathReceipt);
  return minted ? { state: "arrived", txHash: transfer.destinationTxHash } : { state: "pending" };
}
