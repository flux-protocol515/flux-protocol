import { fetchPathAttestation, pathMessengerAbi, type PathMint } from "@flux/providers";
import { isAddressEqual, parseEventLogs, type Hash, type Hex } from "viem";
import type { Keeper } from "./keeper";
import { hasElapsed } from "./timeouts";

const AUTO_COMPLETE_AFTER_MS = 15 * 60 * 1000;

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

async function completeOnRobinhood(keeper: Keeper, mint: PathMint): Promise<Hash> {
  const hash = await keeper.robinhoodWallet.writeContract({
    address: keeper.deployment.path.robinhoodMessenger,
    abi: pathMessengerAbi,
    functionName: "completeSend",
    args: [
      mint.witnessPayload,
      mint.witnessSignature,
      mint.authorizerSignature,
      mint.mintAmount,
      mint.expiresAt,
    ],
  });
  const receipt = await keeper.robinhood.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`Robinhood completeSend reverted: ${hash}`);
  return hash;
}

/** Follows a PATH burn until its USDG is minted to the recipient on Robinhood Chain. */
export async function findArrival(keeper: Keeper, pathReceipt: Hex, sinceIso?: string): Promise<Arrival> {
  const { transfer, mint } = await fetchPathAttestation(keeper.deployment.path.apiUrl, pathReceipt);
  if (transfer.state === "failed") return transfer;
  if (transfer.state === "completed") {
    const minted = await isMintedOnChain(keeper, transfer.destinationTxHash, pathReceipt);
    return minted ? { state: "arrived", txHash: transfer.destinationTxHash } : { state: "pending" };
  }
  if (mint && (!sinceIso || hasElapsed(sinceIso, AUTO_COMPLETE_AFTER_MS))) {
    const hash = await completeOnRobinhood(keeper, mint);
    return { state: "arrived", txHash: hash };
  }
  return { state: "pending" };
}
