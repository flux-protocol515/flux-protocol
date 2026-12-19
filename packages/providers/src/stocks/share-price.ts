import { isAddressEqual, type Address } from "viem";
import { poolAbi } from "./abi";
import type { StocksContext } from "./context";
import { tickToPrice } from "./price-guard";
import { fetchRobinhoodQuote, type SharePrice } from "./robinhood-quote";

const MULTIPLIER_UNIT = 1e18;

export type PricedStock = {
  symbol: string;
  token: Address;
  pool: Address | null;
  decimals: number;
  uiMultiplier: string;
};

/** `fallbackReason` says why Robinhood's own price was not used. */
export type SourcedPrice = SharePrice & { fallbackReason: string | null };

/** Pools trade tokens, people think in shares. */
export const perShare = (tokenPrice: number, uiMultiplier: string) =>
  tokenPrice / (Number(uiMultiplier) / MULTIPLIER_UNIT);

/** Price right now in the pool that purchases go through. */
async function readPoolPrice({ robinhood, usdg }: StocksContext, stock: PricedStock, address: Address) {
  const pool = { address, abi: poolAbi } as const;
  const [token0, [, tick]] = await Promise.all([
    robinhood.readContract({ ...pool, functionName: "token0" }),
    robinhood.readContract({ ...pool, functionName: "slot0" }),
  ]);
  return perShare(tickToPrice(tick, isAddressEqual(token0, usdg), stock.decimals), stock.uiMultiplier);
}

/** Robinhood's price, or the pool's price while Robinhood has none. Null when neither has one. */
export function createSharePriceReader(ctx: StocksContext, chainId: number) {
  return async function readSharePrice(stock: PricedStock): Promise<SourcedPrice | null> {
    let fallbackReason = "Robinhood has no price for it";
    try {
      const token = { address: stock.token, chainId };
      const quote = await fetchRobinhoodQuote(ctx.stocks.stockTokenApiUrl, stock.symbol, token);
      if (quote) return { ...quote, fallbackReason: null };
    } catch (error) {
      fallbackReason = error instanceof Error ? error.message : String(error);
    }
    if (!stock.pool) return null;
    return { price: await readPoolPrice(ctx, stock, stock.pool), isHalted: false, fallbackReason };
  };
}

export type SharePriceReader = ReturnType<typeof createSharePriceReader>;
