import { describe, expect, it } from "vitest";
import type { RouteQuote } from "./quote";
import { rankQuotes, ROUTE_LABELS } from "./route-engine";

const NOW = new Date("2026-12-17T12:00:00Z");

function quote(overrides: Partial<RouteQuote>): RouteQuote {
  return {
    quoteId: "q",
    providerId: "provider-a",
    sourceChain: "sui",
    sourceAsset: "usdc-sui",
    destinationChain: "robinhood",
    destinationAsset: "usdc-rh",
    inputAmount: "1000000000",
    expectedOutput: "998000000",
    estimatedDurationSeconds: 180,
    expiresAt: "2026-12-17T12:05:00Z",
    routeSteps: [],
    executionPayload: {},
    ...overrides,
  };
}

describe("rankQuotes", () => {
  it("puts the quote with the higher output first and labels it", () => {
    const low = quote({ quoteId: "low", expectedOutput: "950000000" });
    const high = quote({ quoteId: "high", expectedOutput: "998000000", estimatedDurationSeconds: 240 });
    const [first, second] = rankQuotes([low, high], { now: NOW });
    expect(first?.quote.quoteId).toBe("high");
    expect(first?.labels).toContain(ROUTE_LABELS.BEST_OUTPUT);
    expect(second?.labels).toEqual([ROUTE_LABELS.FASTEST]);
  });

  it("drops expired quotes", () => {
    const expired = quote({ expiresAt: "2026-12-17T11:59:59Z" });
    expect(rankQuotes([expired], { now: NOW })).toEqual([]);
  });

  it("drops quotes above the price impact limit", () => {
    const risky = quote({ priceImpactBps: 500 });
    expect(rankQuotes([risky], { now: NOW, maxPriceImpactBps: 300 })).toEqual([]);
  });

  it("drops quotes with zero output", () => {
    expect(rankQuotes([quote({ expectedOutput: "0" })], { now: NOW })).toEqual([]);
  });

  it("uses provider reliability to break near ties", () => {
    const a = quote({ quoteId: "a", providerId: "provider-a" });
    const b = quote({ quoteId: "b", providerId: "provider-b" });
    const ranked = rankQuotes([a, b], { now: NOW, reliability: { "provider-a": 0.2, "provider-b": 0.99 } });
    expect(ranked[0]?.quote.quoteId).toBe("b");
  });

  it("keeps amounts above 2^53 exact", () => {
    const big = quote({ quoteId: "big", expectedOutput: "900000000000000000001" });
    const bigger = quote({ quoteId: "bigger", expectedOutput: "900000000000000000002" });
    expect(rankQuotes([big, bigger], { now: NOW })[0]?.labels).toContain(ROUTE_LABELS.BEST_OUTPUT);
    expect(rankQuotes([big, bigger], { now: NOW })[0]?.quote.quoteId).toBe("bigger");
  });
});
