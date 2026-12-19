import { z } from "zod";
import { fetchJson } from "./fetch-json";
import { perShare } from "./share-price";

const HOUR_SECONDS = 3_600;
const DAY_HOURS = 24;

/** Two extra days, because quiet pools may not have traded since yesterday. */
const HISTORY_HOURS = 3 * DAY_HOURS;

const price = z.number().positive();
const responseSchema = z.object({
  data: z.object({
    attributes: z.object({
      ohlcv_list: z.array(z.tuple([z.number().int(), price, price, price, price, z.number()])),
    }),
  }),
});

/** Dollars per share at the end of one hour. `time` is when that hour starts, in Unix seconds. */
export type HourlyPrice = { time: number; close: number };
export type MarketPool = { pool: string; token: string; uiMultiplier: string };
export type MarketSummary = { changePercent: number | null; trend: number[] };

export function parsePrices(body: unknown, uiMultiplier: string): HourlyPrice[] {
  return responseSchema
    .parse(body)
    .data.attributes.ohlcv_list.map(([time, , , , close]) => ({ time, close: perShare(close, uiMultiplier) }))
    .sort((a, b) => a.time - b.time);
}

async function fetchPrices(baseUrl: string, market: MarketPool): Promise<HourlyPrice[]> {
  const url = new URL(`${baseUrl}/pools/${market.pool}/ohlcv/hour`);
  url.search = new URLSearchParams({
    limit: String(HISTORY_HOURS),
    currency: "usd",
    token: market.token,
    // Hours without a trade repeat the last price instead of leaving holes.
    include_empty_intervals: "true",
  }).toString();
  return parsePrices(await fetchJson(url.href), market.uiMultiplier);
}

/** Change over 24 hours and one point per hour in between. Null without any trade. */
export function summarizeMarket(hourly: readonly HourlyPrice[], nowSeconds: number): MarketSummary | null {
  const last = hourly.at(-1);
  if (!last) return null;
  const closeAt = (time: number) => hourly.filter((hour) => hour.time + HOUR_SECONDS <= time).at(-1)?.close;
  const past = Array.from({ length: DAY_HOURS }, (_, index) =>
    closeAt(nowSeconds - (DAY_HOURS - index) * HOUR_SECONDS),
  );
  const [dayAgo] = past;
  return {
    changePercent: dayAgo === undefined ? null : (last.close / dayAgo - 1) * 100,
    trend: [...past.filter((close) => close !== undefined), last.close],
  };
}

/** Prices of the pools that purchases go through. */
export function createMarketData(baseUrl: string) {
  return {
    summary: async (market: MarketPool) =>
      summarizeMarket(await fetchPrices(baseUrl, market), Date.now() / 1_000),
  };
}

export type MarketData = ReturnType<typeof createMarketData>;
