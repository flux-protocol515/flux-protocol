import {
  reverseForwarderEventsAbi,
  reverseForwarderFactoryCall,
  type FactoryCall,
  type FactoryFunction,
  type StoredReversePayload,
} from "@flux/providers";
import { erc20Abi, parseEventLogs, type Address, type Hash } from "viem";
import { assertPredicted, sendFactoryCall } from "./factory";
import type { Keeper, ReverseKeeper } from "./keeper";
import type { ReverseTransfer } from "./reverse-delivery";

/** Public RPCs reject wide log queries, so the search walks back in ranges of this size. */
const LOG_RANGE_BLOCKS = 1_000n;

export type ForwarderOutcome = { event: "Forwarded" | "Refunded"; txHash: Hash };

export function reverseKeeper(keeper: Keeper): ReverseKeeper {
  if (!keeper.reverse) throw new Error("The Robinhood to Sui keeper is not configured");
  return keeper.reverse;
}

export function reverseFactoryCall(
  keeper: Keeper,
  functionName: FactoryFunction,
  { terms }: StoredReversePayload,
): FactoryCall {
  const { forwarderFactory } = reverseKeeper(keeper);
  return reverseForwarderFactoryCall(
    { legacyFactories: keeper.legacyFactories, forwarderFactory },
    functionName,
    terms,
  );
}

export function assertForwarderMatches(keeper: Keeper, payload: StoredReversePayload): Promise<void> {
  return assertPredicted(keeper, reverseFactoryCall(keeper, "predict", payload), payload.forwarder);
}

export function usdgBalance(keeper: Keeper, forwarder: Address): Promise<bigint> {
  return keeper.parentChain.readContract({
    address: keeper.deployment.parentChainUsdg,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [forwarder],
  });
}

async function outcomeInRange(
  keeper: Keeper,
  filter: { address: Address; fromBlock: bigint; toBlock: bigint },
  amount: bigint,
): Promise<ForwarderOutcome | null> {
  const logs = await keeper.parentChain.getLogs(filter);
  const moved = parseEventLogs({ abi: reverseForwarderEventsAbi, logs }).find(
    (log) => (log.eventName === "Forwarded" ? log.args.usdgIn : log.args.amount) >= amount,
  );
  return moved ? { event: moved.eventName, txHash: moved.transactionHash } : null;
}

/**
 * Forwarding and refunding are open to anyone, and the keeper may stop between sending and
 * recording. This finds what already happened, searching back to when the transfer was created.
 * Moves below `amount` are ignored: they can only be dust that someone else sent.
 */
export async function findForwarderOutcome(
  keeper: Keeper,
  { payload, createdAt }: ReverseTransfer,
  amount: bigint,
): Promise<ForwarderOutcome | null> {
  if (!(await keeper.parentChain.getCode({ address: payload.forwarder }))) return null;
  const oldest = BigInt(Math.floor(Date.parse(createdAt) / 1000));
  let toBlock = await keeper.parentChain.getBlockNumber({ cacheTime: 0 });
  while (toBlock > 0n) {
    const { timestamp } = await keeper.parentChain.getBlock({ blockNumber: toBlock });
    if (timestamp < oldest) return null;
    const fromBlock = toBlock > LOG_RANGE_BLOCKS ? toBlock - LOG_RANGE_BLOCKS + 1n : 0n;
    const outcome = await outcomeInRange(keeper, { address: payload.forwarder, fromBlock, toBlock }, amount);
    if (outcome) return outcome;
    toBlock = fromBlock - 1n;
  }
  return null;
}

/** Swaps the delivered USDG to USDC and burns it to Sui in one transaction. */
export function deployAndForward(keeper: Keeper, payload: StoredReversePayload): Promise<Hash> {
  return sendFactoryCall(keeper, reverseFactoryCall(keeper, "deployAndForward", payload), "deployAndForward");
}
