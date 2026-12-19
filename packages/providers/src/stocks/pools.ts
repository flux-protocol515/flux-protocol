import { BaseError, ContractFunctionRevertedError, zeroAddress, type Address } from "viem";
import { quoterV2Abi } from "../cctp-path/abi";
import { poolFactoryAbi } from "./abi";
import type { StocksContext } from "./context";

const FEE_TIERS = [100, 500, 3_000, 10_000] as const;
const USDG_UNIT = 1_000_000n;
const BPS = 10_000n;

/** Purchase sizes tried against a pool, smallest first. The largest good one becomes the limit. */
const ORDER_SIZES = [25n, 50n, 100n, 250n, 500n, 1_000n, 2_500n, 5_000n, 10_000n].map((n) => n * USDG_UNIT);

export type StockPool = { address: Address; fee: number; maxOrder: bigint };
export type StockSwap = { tokenIn: Address; tokenOut: Address; amountIn: bigint; fee: number };

/** An order of `size` and the USDG that comes back when the stock is sold again at once. */
export type RoundTrip = { size: bigint; back: bigint };

type MeasuredPool = StockPool & { back: bigint };

/** Output of a swap on Robinhood Chain at the current price, without sending anything. */
export async function quoteStockSwap({ robinhood, stocks }: StocksContext, swap: StockSwap): Promise<bigint> {
  const { result } = await robinhood.simulateContract({
    address: stocks.quoterV2,
    abi: quoterV2Abi,
    functionName: "quoteExactInputSingle",
    args: [{ ...swap, sqrtPriceLimitX96: 0n }],
  });
  return result[0];
}

export function findPool({ robinhood, stocks, usdg }: StocksContext, stock: Address, fee: number) {
  return robinhood.readContract({
    address: stocks.uniswapFactory,
    abi: poolFactoryAbi,
    functionName: "getPool",
    args: [usdg, stock, fee],
  });
}

/** A pool without enough liquidity reverts. Any other failure, such as a lost connection, is real. */
const isRevert = (error: unknown) =>
  error instanceof BaseError &&
  error.walk((cause) => cause instanceof ContractFunctionRevertedError) !== null;

/** The pool fee twice plus the price impact is what stays behind. */
async function measureRoundTrip(
  ctx: StocksContext,
  stock: Address,
  fee: number,
  size: bigint,
): Promise<RoundTrip> {
  try {
    const bought = await quoteStockSwap(ctx, {
      tokenIn: ctx.usdg,
      tokenOut: stock,
      amountIn: size,
      fee,
    });
    if (bought === 0n) return { size, back: 0n };
    const back = await quoteStockSwap(ctx, {
      tokenIn: stock,
      tokenOut: ctx.usdg,
      amountIn: bought,
      fee,
    });
    return { size, back };
  } catch (error) {
    if (isRevert(error)) return { size, back: 0n };
    throw error;
  }
}

/** The last order before one costs more than `maxCostBps`. Expects the smallest order first. */
export function largestGoodOrder(trips: readonly RoundTrip[], maxCostBps: number): RoundTrip | null {
  const firstBad = trips.findIndex(({ size, back }) => back * BPS < size * (BPS - BigInt(maxCostBps)));
  return (firstBad === -1 ? trips.at(-1) : trips[firstBad - 1]) ?? null;
}

async function measureTier(ctx: StocksContext, stock: Address, fee: number, maxCostBps: number) {
  const address = await findPool(ctx, stock, fee);
  if (address === zeroAddress) return null;
  const trips = await Promise.all(ORDER_SIZES.map((size) => measureRoundTrip(ctx, stock, fee, size)));
  const order = largestGoodOrder(trips, maxCostBps);
  return order && { address, fee, maxOrder: order.size, back: order.back };
}

/** Bigger orders win; for the same order, the pool that returns more. */
function isBetter(a: MeasuredPool, b: MeasuredPool): boolean {
  return a.maxOrder === b.maxOrder ? a.back > b.back : a.maxOrder > b.maxOrder;
}

/** The best pool and the largest purchase that costs at most `maxRoundTripBps` to undo. */
export async function measurePool(
  ctx: StocksContext,
  stock: Address,
  maxRoundTripBps: number,
): Promise<StockPool | null> {
  const tiers = await Promise.all(FEE_TIERS.map((fee) => measureTier(ctx, stock, fee, maxRoundTripBps)));
  const best = tiers
    .filter((tier) => tier !== null)
    .reduce<MeasuredPool | null>((top, tier) => (top && !isBetter(tier, top) ? top : tier), null);
  return best && { address: best.address, fee: best.fee, maxOrder: best.maxOrder };
}
