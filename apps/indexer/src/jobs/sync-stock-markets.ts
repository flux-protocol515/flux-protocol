import { setTimeout as sleep } from "node:timers/promises";
import type { StockRow, StocksRepository } from "@flux/db";
import type { MarketData } from "@flux/providers";
import { isComplete } from "./price-history";
import { toHistory } from "./sync-stock-prices";
import type { Job } from "./types";

/** The public market API refuses callers that ask more than a few times a minute. */
const PAUSE_MS = 10_000;
/** Long enough for the source to accept calls again after it refused one. */
const REFUSED_PAUSE_MS = 60_000;

/** Borrows the 24h change and trend of stocks that do not have a day of own prices yet. */
export function syncStockMarketsJob(stocks: StocksRepository, marketData: MarketData): Job {
  async function update({ id, pool_address: pool, token_address: token, ui_multiplier }: StockRow) {
    if (!pool) return;
    const summary = await marketData.summary({ pool, token, uiMultiplier: ui_multiplier });
    if (summary) await stocks.setTrend(id, summary);
    await sleep(PAUSE_MS);
  }
  return {
    name: "sync-stock-markets",
    async run(logger) {
      const refused: StockRow[] = [];
      const rows = await stocks.listEnabled();
      const incomplete = rows.filter((row) => !isComplete(toHistory(row), Date.now()));
      for (const row of incomplete)
        await update(row).catch(async () => {
          refused.push(row);
          await sleep(REFUSED_PAUSE_MS);
        });
      // What was refused gets one more try at the end.
      for (const row of refused)
        await update(row).catch((err: unknown) =>
          logger.warn({ err, symbol: row.symbol }, "stock trend was not updated"),
        );
      if (incomplete.length > 0)
        logger.info({ updated: incomplete.length, retried: refused.length }, "stock trends updated");
    },
  };
}
