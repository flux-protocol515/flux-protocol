import { getAddress, isAddress, type Address } from "viem";
import { z } from "zod";
import { fetchJson } from "./fetch-json";

const feedSchema = z.object({
  proxyAddress: z.string().nullish(),
  feedType: z.string().nullish(),
  docs: z
    .object({
      baseAsset: z.string().nullish(),
      assetClass: z.string().nullish(),
      quoteAsset: z.string().nullish(),
    })
    .nullish(),
});

type Feed = z.infer<typeof feedSchema>;

const symbolOf = (feed: Feed) => feed.docs?.baseAsset?.toUpperCase().split(".")[0];

/** Some stocks have a second feed for trading around the clock. The standard one is preferred. */
const isStandard = (feed: Feed) => !feed.feedType?.startsWith("247");

/** Chainlink feeds by ticker. Only used for tokens already proven genuine, whose tickers are unique. */
export function indexFeeds(directory: unknown): Map<string, Address> {
  const feeds = z.array(feedSchema).parse(directory);
  const bySymbol = new Map<string, Address>();
  for (const feed of [...feeds].sort((a, b) => Number(isStandard(b)) - Number(isStandard(a)))) {
    const symbol = symbolOf(feed);
    if (!symbol || feed.docs?.quoteAsset !== "USD" || !feed.proxyAddress) continue;
    if (!isAddress(feed.proxyAddress, { strict: false }) || bySymbol.has(symbol)) continue;
    bySymbol.set(symbol, getAddress(feed.proxyAddress));
  }
  return bySymbol;
}

export async function fetchFeeds(url: string): Promise<Map<string, Address>> {
  return indexFeeds(await fetchJson(url));
}
