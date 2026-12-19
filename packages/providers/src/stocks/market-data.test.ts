import { describe, expect, it } from "vitest";
import { parsePrices, summarizeMarket } from "./market-data";

const HOUR = 3_600;
const body = (list: number[][]) => ({ data: { attributes: { ohlcv_list: list } } });
const ONE = (10n ** 18n).toString();

describe("parsePrices", () => {
  it("sorts by time and converts token prices to share prices", () => {
    const list = [
      [200, 20, 24, 18, 22, 5],
      [100, 10, 12, 8, 10, 5],
    ];
    const prices = parsePrices(body(list), (2n * 10n ** 18n).toString());
    expect(prices).toEqual([
      { time: 100, close: 5 },
      { time: 200, close: 11 },
    ]);
  });

  it("refuses a price that is not positive", () => {
    expect(() => parsePrices(body([[100, 0, 1, 1, 1, 0]]), ONE)).toThrow();
  });
});

describe("summarizeMarket", () => {
  const flat = (time: number, close: number) => ({ time, close });

  it("compares with the price 24 hours ago, also when the last trade is old", () => {
    const now = 100 * HOUR;
    const summary = summarizeMarket([flat(70 * HOUR, 100), flat(80 * HOUR, 110)], now);
    expect(summary?.changePercent).toBeCloseTo(10);
    expect(summary?.trend).toHaveLength(25);
  });

  it("has no change when the history is too short", () => {
    const summary = summarizeMarket([flat(99 * HOUR, 100)], 100 * HOUR);
    expect(summary).toEqual({ changePercent: null, trend: [100] });
  });

  it("is null without trades", () => {
    expect(summarizeMarket([], 100 * HOUR)).toBeNull();
  });
});
