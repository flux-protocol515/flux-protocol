import { isAddressEqual, type Address } from "viem";
import { poolAbi, priceFeedAbi } from "./abi";
import type { StocksContext } from "./context";
import { findPool } from "./pools";

const USDG_DECIMALS = 6;
const AVERAGE_SECONDS = 30 * 60;

export type PriceGuardOptions = {
  /** How far the price to pay may be from the reference price. */
  maxDeviationBps: number;
  /** Feeds pause while the stock market is closed, so this must span a long weekend. */
  maxFeedAgeSeconds: number;
};

export type GuardedPurchase = {
  stock: Address;
  decimals: number;
  priceFeed: Address | null;
  poolFee: number;
  usdgIn: bigint;
  stockOut: bigint;
};

/** USD paid per whole token. Floating point is enough here: it is only compared, never transferred. */
export function unitPrice(usdgIn: bigint, stockOut: bigint, decimals: number): number {
  return Number(usdgIn) / 10 ** USDG_DECIMALS / (Number(stockOut) / 10 ** decimals);
}

/** Only paying too much is dangerous, but a price far below the reference means one of them is wrong. */
export function isPriceFair(paid: number, reference: number, maxDeviationBps: number): boolean {
  if (!(paid > 0) || !(reference > 0)) return false;
  return Math.abs(paid / reference - 1) * 10_000 <= maxDeviationBps;
}

/** The price a pool tick stands for, as USD per whole stock token. */
export function tickToPrice(tick: number, isUsdgToken0: boolean, stockDecimals: number): number {
  const stockPerUsdg = isUsdgToken0 ? 1.0001 ** tick : 1.0001 ** -tick;
  return 10 ** (stockDecimals - USDG_DECIMALS) / stockPerUsdg;
}

/** Chainlink price, or null when it is too old to trust. Splits and dividends are already included. */
async function readFeed({ robinhood }: StocksContext, feed: Address, maxAgeSeconds: number) {
  const contract = { address: feed, abi: priceFeedAbi } as const;
  const [decimals, [, answer, , updatedAt]] = await Promise.all([
    robinhood.readContract({ ...contract, functionName: "decimals" }),
    robinhood.readContract({ ...contract, functionName: "latestRoundData" }),
  ]);
  const age = Math.floor(Date.now() / 1000) - Number(updatedAt);
  return answer > 0n && age <= maxAgeSeconds ? Number(answer) / 10 ** decimals : null;
}

/** Average pool price of the last half hour, which a single large trade cannot move much. */
async function readAverage(ctx: StocksContext, { stock, poolFee, decimals }: GuardedPurchase) {
  const pool = { address: await findPool(ctx, stock, poolFee), abi: poolAbi } as const;
  const [token0, [ticks]] = await Promise.all([
    ctx.robinhood.readContract({ ...pool, functionName: "token0" }),
    ctx.robinhood.readContract({ ...pool, functionName: "observe", args: [[AVERAGE_SECONDS, 0]] }),
  ]);
  const [start, end] = ticks;
  if (start === undefined || end === undefined) return null;
  return tickToPrice(Number(end - start) / AVERAGE_SECONDS, isAddressEqual(token0, ctx.usdg), decimals);
}

/** Compares the price to pay with Chainlink, or with the pool's own average where no feed exists. */
export async function evaluatePrice(ctx: StocksContext, purchase: GuardedPurchase, options: PriceGuardOptions) {
  const reference = purchase.priceFeed
    ? await readFeed(ctx, purchase.priceFeed, options.maxFeedAgeSeconds)
    : await readAverage(ctx, purchase);
  const paid = unitPrice(purchase.usdgIn, purchase.stockOut, purchase.decimals);
  return {
    fair: reference !== null && isPriceFair(paid, reference, options.maxDeviationBps),
    referencePrice: reference,
  };
}

export async function checkPrice(ctx: StocksContext, purchase: GuardedPurchase, options: PriceGuardOptions) {
  return (await evaluatePrice(ctx, purchase, options)).fair;
}
