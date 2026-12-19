import { afterEach, describe, expect, it, vi } from "vitest";
import type { StocksContext } from "./context";
import { parseRobinhoodQuote } from "./robinhood-quote";
import { createSharePriceReader, type PricedStock } from "./share-price";

const NOW = Date.parse("2026-12-18T15:00:10Z");
const USDG = "0x1111111111111111111111111111111111111111";
const TOKEN = "0xAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAaAa";
const token = { address: TOKEN.toLowerCase(), chainId: 4663 };

/** Shaped like the documented response. */
const quote = {
  tokenSymbol: "AAA",
  deployments: [{ contractAddress: TOKEN, chainId: 4663 }],
  bid: "213.45",
  ask: "213.47",
  currency: "USD",
  dailyTradingVolume: "1000",
  isTradingHalt: false,
  generatedAt: "2026-12-18T15:00:00Z",
};
const parse = (change: object) => parseRobinhoodQuote({ quotes: [{ ...quote, ...change }] }, token, NOW);

describe("parseRobinhoodQuote", () => {
  it("takes the middle of bid and ask", () => {
    expect(parse({})?.price).toBeCloseTo(213.46);
    expect(parse({})?.isHalted).toBe(false);
  });

  it("keeps the trading halt", () => {
    expect(parse({ isTradingHalt: true })?.isHalted).toBe(true);
  });

  it("has no price when a side is missing, the quote is old or the token is another one", () => {
    expect(parse({ bid: "0" })).toBeNull();
    expect(parse({ ask: "0" })).toBeNull();
    expect(parse({ generatedAt: "2026-12-18T14:00:00Z" })).toBeNull();
    expect(parse({ deployments: [{ contractAddress: USDG, chainId: 4663 }] })).toBeNull();
    expect(parse({ deployments: [{ contractAddress: TOKEN, chainId: 1 }] })).toBeNull();
  });

  it("refuses an answer it does not understand", () => {
    expect(() => parse({ currency: "EUR" })).toThrow();
    expect(() => parse({ bid: "n/a" })).toThrow();
  });
});

describe("createSharePriceReader", () => {
  afterEach(() => vi.unstubAllGlobals());

  // At tick 0 one raw USDG buys one raw stock unit, so 18 decimals against 6 make 1e12 dollars.
  const readContract = ({ functionName }: { functionName: string }) =>
    Promise.resolve(functionName === "token0" ? USDG : [1n, 0, 0, 0, 0, 0, true]);
  const ctx = {
    usdg: USDG,
    robinhood: { readContract },
    stocks: { stockTokenApiUrl: "https://stocks.test" },
  } as unknown as StocksContext;
  const stock: PricedStock = {
    symbol: "AAA",
    token: TOKEN,
    pool: "0x2222222222222222222222222222222222222222",
    decimals: 18,
    uiMultiplier: (2n * 10n ** 18n).toString(),
  };
  const answer = (response: Response) => vi.stubGlobal("fetch", () => Promise.resolve(response));

  it("prefers Robinhood", async () => {
    answer(Response.json({ quotes: [{ ...quote, generatedAt: new Date().toISOString() }] }));
    const result = await createSharePriceReader(ctx, 4663)(stock);
    expect(result?.price).toBeCloseTo(213.46);
    expect(result?.fallbackReason).toBeNull();
  });

  it("reads the pool per share when Robinhood fails", async () => {
    answer(new Response(null, { status: 503 }));
    const result = await createSharePriceReader(ctx, 4663)(stock);
    expect(result?.price).toBeCloseTo(5e11);
    expect(result?.fallbackReason).toContain("503");
  });

  it("has no price when there is no pool either", async () => {
    answer(Response.json({ quotes: [] }));
    expect(await createSharePriceReader(ctx, 4663)({ ...stock, pool: null })).toBeNull();
  });
});
