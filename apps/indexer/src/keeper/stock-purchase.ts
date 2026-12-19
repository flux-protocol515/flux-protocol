import { stockReceiverCall, stockReceiverEventsAbi, type StockPurchase } from "@flux/providers";
import {
  BaseError,
  decodeAbiParameters,
  ExecutionRevertedError,
  erc20Abi,
  isAddressEqual,
  parseEventLogs,
  type Hash,
  type Log,
} from "viem";
import type { Keeper } from "./keeper";

/** Robinhood Chain makes about ten blocks per second, and RPCs limit how many one query may cover. */
const LOG_RANGE = 9_000n;

export type Settlement = { txHash: Hash; asset: string; amount: bigint };
export type PurchaseResult = { state: "settled"; settlement: Settlement } | { state: "waiting" };

async function assertReceiver(keeper: Keeper, purchase: StockPurchase): Promise<void> {
  const { data } = await keeper.robinhood.call(stockReceiverCall(purchase, "predict"));
  const [predicted] = decodeAbiParameters([{ type: "address" }], data ?? "0x");
  if (!isAddressEqual(predicted, purchase.receiver)) throw new Error("Receiver does not match its terms");
}

/** What the receiver did, read from its own events. Null when neither happened. */
export function readSettlement(
  keeper: Pick<Keeper, "deployment">,
  purchase: StockPurchase,
  logs: Log[],
): Settlement | null {
  const own = logs.filter(({ address }) => isAddressEqual(address, purchase.receiver));
  const [event] = parseEventLogs({ abi: stockReceiverEventsAbi, logs: own });
  if (!event) return null;
  const txHash = event.transactionHash;
  if (event.eventName === "Bought")
    return { txHash, asset: purchase.terms.stock, amount: event.args.stockOut };
  return { txHash, asset: keeper.deployment.robinhood.usdg, amount: event.args.amount };
}

/** Anyone may settle a purchase, and the keeper may stop before recording its own transaction. */
async function findEarlier(keeper: Keeper, purchase: StockPurchase, arrivalTxHash: Hash) {
  if (!(await keeper.robinhood.getCode({ address: purchase.receiver }))) return null;
  const { blockNumber } = await keeper.robinhood.getTransactionReceipt({ hash: arrivalTxHash });
  const latest = await keeper.robinhood.getBlockNumber();
  for (let fromBlock = blockNumber; fromBlock <= latest; fromBlock += LOG_RANGE + 1n) {
    const logs = await keeper.robinhood.getLogs({
      address: purchase.receiver,
      fromBlock,
      toBlock: fromBlock + LOG_RANGE < latest ? fromBlock + LOG_RANGE : latest,
    });
    const settlement = readSettlement(keeper, purchase, logs);
    if (settlement) return settlement;
  }
  return null;
}

const isRevert = (error: unknown) =>
  error instanceof BaseError && error.walk((cause) => cause instanceof ExecutionRevertedError) !== null;

/** Sends the call only if it would succeed now. Null when the contract refuses, e.g. on price. */
async function trySettle(
  keeper: Keeper,
  purchase: StockPurchase,
  functionName: "deployAndBuy" | "deployAndRelease",
): Promise<Settlement | null> {
  const call = stockReceiverCall(purchase, functionName);
  const { account } = keeper.robinhoodWallet;
  try {
    await keeper.robinhood.estimateGas({ account, ...call });
  } catch (error) {
    if (isRevert(error)) return null;
    throw error;
  }
  const hash = await keeper.robinhoodWallet.sendTransaction(call);
  const receipt = await keeper.robinhood.waitForTransactionReceipt({ hash });
  // A revert here means the price moved in between. The next run decides again.
  return receipt.status === "success" ? readSettlement(keeper, purchase, receipt.logs) : null;
}

async function hasFunds(keeper: Keeper, purchase: StockPurchase): Promise<boolean> {
  const balance = await keeper.robinhood.readContract({
    address: keeper.deployment.robinhood.usdg,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [purchase.receiver],
  });
  return balance > purchase.terms.keeperFee;
}

/**
 * Buys the stock with the USDG that arrived. While the price is worse than the fixed minimum it
 * keeps waiting, and after the release time it hands the USDG to the user instead.
 */
export async function completePurchase(
  keeper: Keeper,
  purchase: StockPurchase,
  arrivalTxHash: Hash,
): Promise<PurchaseResult> {
  await assertReceiver(keeper, purchase);
  const earlier = await findEarlier(keeper, purchase, arrivalTxHash);
  if (earlier) return { state: "settled", settlement: earlier };
  const bought = (await hasFunds(keeper, purchase))
    ? await trySettle(keeper, purchase, "deployAndBuy")
    : null;
  if (bought) return { state: "settled", settlement: bought };
  if (BigInt(Math.floor(Date.now() / 1000)) < purchase.terms.releaseAfter) return { state: "waiting" };
  const released = await trySettle(keeper, purchase, "deployAndRelease");
  return released ? { state: "settled", settlement: released } : { state: "waiting" };
}
