import type { StockLogosRepository, StocksRepository, SyncedStock } from "@flux/db";
import {
  isGenuineStock,
  looksLikeStock,
  measurePool,
  readStockToken,
  type StocksContext,
} from "@flux/providers";
import type { Logger } from "pino";
import type { Address } from "viem";
import { forEachLimited } from "./for-each-limited";
import { syncLogo } from "./stock-logo";
import { loadStockSources, type StockSources } from "./stock-sources";
import type { Job } from "./types";

export type SyncStocksDeps = {
  context: StocksContext;
  chainId: number;
  stocks: StocksRepository;
  logos: StockLogosRepository;
  maxRoundTripBps: number;
};

/** Safe to look up by ticker: the token is proven genuine by now, so the ticker is the real one. */
const fallbackLogoUrl = ({ stocks }: StocksContext, symbol: string) =>
  `${stocks.logoBaseUrl}${encodeURIComponent(symbol)}.png`;

/** Everything that cannot be read from chain. */
function fromDirectories(
  context: StocksContext,
  { assets, feeds, listings }: StockSources,
  { address, symbol }: { address: Address; symbol: string },
) {
  const ticker = symbol.toUpperCase();
  return {
    price_feed: feeds.get(ticker) ?? null,
    ...(listings && { listing: listings.get(ticker) ?? null }),
    logo_source_url: assets?.get(address) ?? fallbackLogoUrl(context, symbol),
  };
}

async function readStock(
  { context, maxRoundTripBps }: SyncStocksDeps,
  address: Address,
  sources: StockSources,
): Promise<SyncedStock> {
  const token = await readStockToken(context, address);
  const pool = await measurePool(context, address, maxRoundTripBps);
  return {
    token_address: address.toLowerCase(),
    symbol: token.symbol,
    name: token.name,
    decimals: token.decimals,
    ui_multiplier: token.uiMultiplier.toString(),
    is_token_paused: token.isPaused,
    pool_fee: pool?.fee ?? null,
    pool_address: pool?.address.toLowerCase() ?? null,
    max_order_usdg: pool?.maxOrder.toString() ?? null,
    ...fromDirectories(context, sources, { address, symbol: token.symbol }),
    synced_at: new Date().toISOString(),
  };
}

/**
 * Fills the stock registry: finds genuine tokens in public sources, then reads everything else from
 * chain. New stocks stay disabled until an admin enables them.
 */
export function syncStocksJob(deps: SyncStocksDeps): Job {
  const { context, chainId, stocks, logos } = deps;
  async function syncStock(address: Address, sources: StockSources, logger: Logger) {
    if (!(await isGenuineStock(context, address))) return false;
    const row = await stocks.upsertSynced(await readStock(deps, address, sources));
    await syncLogo({ stocks, logos }, row, fallbackLogoUrl(context, row.symbol)).catch((err: unknown) =>
      logger.warn({ err, symbol: row.symbol }, "stock logo was not updated"),
    );
    return true;
  }
  return {
    name: "sync-stocks",
    async run(logger) {
      const sources = await loadStockSources({ context, chainId, stocks, logger });
      const { candidates } = sources;
      const looks = await Promise.all(candidates.map((address) => looksLikeStock(context, address)));
      const likely = candidates.filter((_, index) => looks[index]);
      const count = { synced: 0, failed: 0 };
      // Public RPCs refuse a request now and then, so what failed gets one more try at the end.
      const retry: Address[] = [];
      const attempt = async (address: Address) => {
        if (await syncStock(address, sources, logger)) count.synced += 1;
      };
      await forEachLimited(likely, (address) => attempt(address).catch(() => void retry.push(address)));
      await forEachLimited(retry, (address) =>
        attempt(address).catch((err: unknown) => {
          count.failed += 1;
          logger.error({ err, token: address }, "stock was not synced");
        }),
      );
      logger.info(count, "stock registry synced");
    },
  };
}
