import { z } from "zod";
import { fetchJson } from "./fetch-json";
import { deploymentsSchema } from "./robinhood-assets";

/** Robinhood refreshes a quote every 15 seconds. One this old means that it stopped doing so. */
const MAX_AGE_MS = 15 * 60_000;

const quoteSchema = z.object({
  tokenSymbol: z.string(),
  deployments: deploymentsSchema,
  bid: z.coerce.number().nonnegative(),
  ask: z.coerce.number().nonnegative(),
  currency: z.literal("USD"),
  isTradingHalt: z.boolean().default(false),
  generatedAt: z.string().datetime({ offset: true }),
});
const responseSchema = z.object({ quotes: z.array(quoteSchema) });

/** Dollars per share. */
export type SharePrice = { price: number; isHalted: boolean };
export type QuotedToken = { address: string; chainId: number };

/**
 * The middle between bid and ask. Both are for one share of the company, so the token's multiplier
 * does not apply. Null when there is no usable price: a missing side is sent as "0".
 */
export function parseRobinhoodQuote(body: unknown, token: QuotedToken, nowMs: number): SharePrice | null {
  // Matched by address, because tickers can be copied.
  const quote = responseSchema
    .parse(body)
    .quotes.find(({ deployments }) =>
      deployments.some(
        ({ contractAddress, chainId }) =>
          chainId === token.chainId && contractAddress.toLowerCase() === token.address.toLowerCase(),
      ),
    );
  if (!quote || quote.bid === 0 || quote.ask === 0) return null;
  if (nowMs - Date.parse(quote.generatedAt) > MAX_AGE_MS) return null;
  return { price: (quote.bid + quote.ask) / 2, isHalted: quote.isTradingHalt };
}

/** Price of the stock from Robinhood's public stock token API. */
export async function fetchRobinhoodQuote(baseUrl: string, symbol: string, token: QuotedToken) {
  const body = await fetchJson(`${baseUrl}/prices/${encodeURIComponent(symbol)}`);
  return parseRobinhoodQuote(body, token, Date.now());
}
