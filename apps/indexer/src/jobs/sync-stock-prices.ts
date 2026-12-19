import type { StockRow, StocksRepository } from "@flux/db";
import type { SharePriceReader } from "@flux/providers";
import type { Address } from "viem";
import { forEachLimited } from "./for-each-limited";
import { addPrice, summarizeHistory, type PriceHistory } from "./price-history";
import type { Job } from "./types";

export function toHistory({ market_history, market_history_at }: StockRow): PriceHistory | null {
  return market_history && market_history_at
    ? { prices: market_history, at: Date.parse(market_history_at) }
    : null;
}

const toPricedStock = (row: StockRow) => ({
  symbol: row.symbol,
  token: row.token_address as Address,
  pool: row.pool_address as Address | null,
  decimals: row.decimals,
  uiMultiplier: row.ui_multiplier,
});

/** Stores the current price of every enabled stock, and one price per hour for the 24 hour change. */
export function syncStockPricesJob(stocks: StocksRepository, readPrice: SharePriceReader): Job {
  /** Why Robinhood's price was not used, or null when it was. */
  async function update(row: StockRow): Promise<string | null> {
    const current = await readPrice(toPricedStock(row));
    if (!current) return "no source has a price";
    const { price, isHalted, fallbackReason } = current;
    const now = Date.now();
    const history = addPrice(toHistory(row), price, now);
    await stocks.setPrice(row.id, { price, isHalted, at: now, history });
    const summary = summarizeHistory(history, price);
    if (summary) await stocks.setTrend(row.id, summary);
    return fallbackReason;
  }
  return {
    name: "sync-stock-prices",
    async run(logger) {
      const problems = new Map<string, string>();
      await forEachLimited(await stocks.listEnabled(), async (row) => {
        const problem = await update(row).catch((err: unknown) => String(err));
        if (problem) problems.set(row.symbol, problem);
      });
      if (problems.size > 0)
        logger.warn({ stocks: Object.fromEntries(problems) }, "some prices did not come from Robinhood");
    },
  };
}
