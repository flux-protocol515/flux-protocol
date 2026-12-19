import { KEEPER_FEE_MARGIN_BPS } from "./constants";
import type { CctpPathContext } from "./context";
import { addMargin } from "./pricing";
import { quoteSwap } from "./uniswap";

type FeeContext = Pick<CctpPathContext, "deployment" | "parentChain">;

/** What `gas` costs on the parent chain right now, in wei. */
async function gasCost({ parentChain }: FeeContext, gas: bigint): Promise<bigint> {
  const [{ baseFeePerGas }, priorityFee] = await Promise.all([
    parentChain.getBlock(),
    parentChain.estimateMaxPriorityFeePerGas(),
  ]);
  if (baseFeePerGas === null) throw new Error("The parent chain reports no base fee");
  return gas * (baseFeePerGas + priorityFee);
}

/**
 * The fee that pays the keeper for `gas`, in USDC base units. It follows the current gas price and
 * the current ETH price on Uniswap. The quote fixes it, so the margin covers gas that gets more
 * expensive before the keeper acts.
 */
export async function quoteKeeperFee(ctx: FeeContext, gas: bigint): Promise<bigint> {
  return priceGasCost(ctx, await gasCost(ctx, gas));
}

/** Turns wei spent on any chain that uses ETH for gas into a fee in USDC base units. */
export async function priceGasCost(ctx: FeeContext, wei: bigint): Promise<bigint> {
  const { parentChainUsdc, uniswap } = ctx.deployment;
  const cost = await quoteSwap(ctx, {
    tokenIn: uniswap.weth,
    tokenOut: parentChainUsdc,
    amountIn: wei,
    fee: uniswap.wethPoolFee,
  });
  return addMargin(cost, KEEPER_FEE_MARGIN_BPS);
}
