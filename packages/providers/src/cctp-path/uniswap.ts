import type { Address } from "viem";
import { quoterV2Abi } from "./abi";
import type { CctpPathContext } from "./context";

export type SwapRequest = { tokenIn: Address; tokenOut: Address; amountIn: bigint; fee: number };

/** Output of a Uniswap v3 swap on the parent chain at the current price, without sending anything. */
export async function quoteSwap(
  { deployment, parentChain }: Pick<CctpPathContext, "deployment" | "parentChain">,
  swap: SwapRequest,
): Promise<bigint> {
  const { result } = await parentChain.simulateContract({
    address: deployment.uniswap.quoterV2,
    abi: quoterV2Abi,
    functionName: "quoteExactInputSingle",
    args: [{ ...swap, sqrtPriceLimitX96: 0n }],
  });
  return result[0];
}
