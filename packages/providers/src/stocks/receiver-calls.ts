import { encodeFunctionData, type Address, type Hex } from "viem";
import { stockReceiverFactoryAbi } from "./abi";
import type { StockPurchase } from "./purchase-terms";

export type ReceiverFunction = "predict" | "deployAndBuy" | "deployAndRelease";

export function stockReceiverCall(
  { factory, terms }: Pick<StockPurchase, "factory" | "terms">,
  functionName: ReceiverFunction,
): { to: Address; data: Hex } {
  return {
    to: factory,
    data: encodeFunctionData({ abi: stockReceiverFactoryAbi, functionName, args: [terms] }),
  };
}
