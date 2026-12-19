import type { StocksRepository } from "@flux/db";
import {
  fetchCandidates,
  fetchFeeds,
  fetchListings,
  fetchRobinhoodAssets,
  type RobinhoodAssets,
  type StocksContext,
} from "@flux/providers";
import type { Logger } from "pino";
import { getAddress, type Address } from "viem";

/** What public directories know about stocks. */
export type StockSources = {
  /** Tokens to look at. Each one is still checked on chain before it is stored. */
  candidates: Address[];
  /** Null when Robinhood's API is down. */
  assets: RobinhoodAssets | null;
  feeds: Map<string, Address>;
  /** Null when the directory is down. */
  listings: Map<string, string> | null;
};

/** A stock that is already registered stays a candidate, so an incomplete list never drops it. */
export const withRegistered = (listed: readonly Address[], registered: readonly string[]): Address[] => [
  ...new Set([...listed, ...registered.map((address) => getAddress(address))]),
];

type SourceOptions = { context: StocksContext; chainId: number; stocks: StocksRepository; logger: Logger };

/** Robinhood's own list comes first; the public token lists only stand in for it. */
export async function loadStockSources(options: SourceOptions): Promise<StockSources> {
  const { context, chainId, stocks, logger } = options;
  const { stockTokenApiUrl, tokenListUrls, priceFeedDirectoryUrl, listingUrls } = context.stocks;
  const orNull = (message: string) => (err: unknown) => {
    logger.warn({ err }, message);
    return null;
  };
  const [assets, feeds, listings, registered] = await Promise.all([
    fetchRobinhoodAssets(stockTokenApiUrl, chainId).catch(orNull("Robinhood's stock list is unavailable")),
    fetchFeeds(priceFeedDirectoryUrl),
    fetchListings(listingUrls).catch(orNull("exchange listings were not updated")),
    stocks.listAll(),
  ]);
  const listed = assets ? [...assets.keys()] : await fetchCandidates(tokenListUrls, chainId);
  const addresses = registered.map((row) => row.token_address);
  return { candidates: withRegistered(listed, addresses), assets, feeds, listings };
}
