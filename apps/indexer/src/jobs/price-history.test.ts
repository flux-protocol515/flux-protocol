import { describe, expect, it } from "vitest";
import { addPrice, isComplete, summarizeHistory, type PriceHistory } from "./price-history";

const HOUR = 3_600_000;

/** One price a minute, rising by one every hour from 100. */
function record(minutes: number): PriceHistory {
  let history: PriceHistory | null = null;
  for (let minute = 0; minute < minutes; minute += 1)
    history = addPrice(history, 100 + Math.floor(minute / 60), minute * 60_000);
  if (!history) throw new Error("nothing recorded");
  return history;
}

describe("price history", () => {
  it("keeps one price per hour", () => {
    expect(record(180)).toEqual({ prices: [100, 101, 102], at: 2 * HOUR });
  });

  it("has no change before 24 hours have passed", () => {
    const history = record(24 * 60);
    expect(isComplete(history, 24 * HOUR - 1)).toBe(false);
    expect(summarizeHistory(history, 200)).toBeNull();
  });

  it("compares with the price 24 hours ago and drops older ones", () => {
    const history = record(30 * 60);
    expect(history.prices).toHaveLength(25);
    expect(isComplete(history, history.at)).toBe(true);
    const summary = summarizeHistory(history, 210);
    expect(summary?.changePercent).toBeCloseTo((210 / 105 - 1) * 100);
    expect(summary?.trend.at(-1)).toBe(210);
  });

  it("starts over after a gap", () => {
    const history = record(30 * 60);
    expect(isComplete(history, history.at + 3 * HOUR)).toBe(false);
    expect(addPrice(history, 50, history.at + 3 * HOUR).prices).toEqual([50]);
  });
});
