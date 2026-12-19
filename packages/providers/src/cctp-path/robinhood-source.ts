import { PATH_IDS, type NetworkDeployment, type TransactionStatus } from "@flux/domain";
import {
  isAddressEqual,
  pad,
  parseEventLogs,
  TransactionReceiptNotFoundError,
  type Address,
  type Hash,
  type Hex,
  type Log,
  type PublicClient,
  type TransactionReceipt,
} from "viem";
import type { NormalizedTransactionStatus } from "../types";
import { pathMessengerAbi } from "./abi";
import type { CctpPathContext } from "./context";

/** One USDG burn on Robinhood Chain. `receipt` tracks it at Paxos, `nonce` marks its mint on chain. */
export type PathSend = { receipt: Hex; nonce: Hex; amount: bigint };

function pathSends(deployment: NetworkDeployment, logs: Log[]) {
  return parseEventLogs({ abi: pathMessengerAbi, eventName: "CrossChainSendInitiated", logs }).filter(
    ({ address, args }) =>
      isAddressEqual(address, deployment.path.robinhoodMessenger) &&
      args.destinationChainId === PATH_IDS.ethereumChainId &&
      args.assetDomainId === PATH_IDS.usdgAssetDomain,
  );
}

/** The USDG burn addressed to `forwarder`, so nobody can claim another user's transaction. */
export function findPathSend(
  deployment: NetworkDeployment,
  logs: Log[],
  forwarder: Address,
): PathSend | null {
  const destination = pad(forwarder, { size: 32 }).toLowerCase();
  const send = pathSends(deployment, logs).find(
    ({ args }) => args.destinationAddress.toLowerCase() === destination,
  );
  return send
    ? { receipt: send.args.receipt, nonce: send.args.nonce, amount: send.args.canonicalAmount }
    : null;
}

async function findReceipt(client: PublicClient, hash: Hash): Promise<TransactionReceipt | null> {
  try {
    return await client.getTransactionReceipt({ hash });
  } catch (error) {
    if (error instanceof TransactionReceiptNotFoundError) return null;
    throw error;
  }
}

export function toSourceStatus(
  deployment: NetworkDeployment,
  receipt: { status: TransactionReceipt["status"]; logs: Log[] } | null,
): TransactionStatus {
  if (!receipt) return "SOURCE_SUBMITTED";
  const burned = receipt.status === "success" && pathSends(deployment, receipt.logs).length > 0;
  return burned ? "PROVIDER_PROCESSING" : "SOURCE_FAILED";
}

/** Status of a transfer that starts on Robinhood Chain, read from the chain itself. */
export async function robinhoodSourceStatus(
  { deployment, robinhood }: CctpPathContext,
  hash: Hash,
): Promise<NormalizedTransactionStatus> {
  const receipt = await findReceipt(robinhood, hash);
  return {
    status: toSourceStatus(deployment, receipt),
    sourceTxHash: hash,
    raw: { blockNumber: receipt?.blockNumber.toString() ?? null },
  };
}
