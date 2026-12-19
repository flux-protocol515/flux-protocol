import { describe, expect, it } from "vitest";
import { largestGoodOrder } from "./pools";
import { indexFeeds } from "./price-feeds";
import { isPriceFair, tickToPrice, unitPrice } from "./price-guard";
import { createPurchaseTerms, parsePurchase, serializePurchase } from "./purchase-terms";
import { toDisplayName } from "./token";
import { mergeCandidates } from "./token-lists";

const A = "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168";
const B = "0x1f7d7550B1b028f7571E69A784071F0205FD2EfA";

describe("mergeCandidates", () => {
  it("keeps one entry per address and only the requested chain", () => {
    const lists = [
      {
        tokens: [
          { chainId: 4663, address: A.toLowerCase() },
          { chainId: 1, address: B },
        ],
      },
      {
        tokens: [
          { chainId: 4663, address: A },
          { chainId: 4663, address: "not-an-address" },
        ],
      },
    ];
    expect(mergeCandidates(lists, 4663)).toEqual([A]);
  });
});

describe("indexFeeds", () => {
  it("prefers the standard feed and skips quotes that are not in USD", () => {
    const feed = (proxyAddress: string, baseAsset: string, rest = {}) => ({
      proxyAddress,
      docs: { baseAsset, quoteAsset: "USD" },
      ...rest,
    });
    const feeds = indexFeeds([
      feed(B, "ONE", { feedType: "247 equities" }),
      feed(A, "ONE"),
      { proxyAddress: A, docs: { baseAsset: "TWO", quoteAsset: "EUR" } },
    ]);
    expect([...feeds]).toEqual([["ONE", A]]);
  });
});

describe("price guard", () => {
  it("prices one whole token", () => {
    expect(unitPrice(50_000_000n, 250_000_000_000_000_000n, 18)).toBeCloseTo(200);
  });

  it("accepts a price inside the limit and refuses everything else", () => {
    expect(isPriceFair(102, 100, 300)).toBe(true);
    expect(isPriceFair(104, 100, 300)).toBe(false);
    expect(isPriceFair(96, 100, 300)).toBe(false);
    expect(isPriceFair(Number.NaN, 100, 300)).toBe(false);
    expect(isPriceFair(100, 0, 300)).toBe(false);
  });

  it("reads the same price from either token order", () => {
    const tick = Math.round(Math.log(1e12 / 200) / Math.log(1.0001));
    expect(tickToPrice(tick, true, 18)).toBeCloseTo(200, 0);
    expect(tickToPrice(-tick, false, 18)).toBeCloseTo(200, 0);
  });
});

describe("largestGoodOrder", () => {
  const trip = (size: bigint, back: bigint) => ({ size, back });

  it("stops before the first order that costs too much, even if a larger one looks fine", () => {
    expect(largestGoodOrder([trip(100n, 100n), trip(1_000n, 980n), trip(2_000n, 2_000n)], 100)?.size).toBe(
      100n,
    );
    expect(largestGoodOrder([trip(100n, 99n), trip(1_000n, 990n)], 100)?.size).toBe(1_000n);
    expect(largestGoodOrder([trip(100n, 0n)], 100)).toBeNull();
  });
});

describe("purchase payload", () => {
  it("survives storage and is absent on plain transfers", () => {
    const terms = createPurchaseTerms({
      stock: A,
      poolFee: 500,
      recipient: B,
      minStock: 1n,
      releaseAfter: 2n,
      keeperFee: 3n,
      feeRecipient: B,
    });
    const purchase = { factory: A, receiver: B, terms } as const;
    const stored = JSON.parse(JSON.stringify({ purchase: serializePurchase(purchase) }));
    expect(parsePurchase(stored)).toEqual(purchase);
    expect(parsePurchase({ forwarder: A })).toBeNull();
  });
});

it("drops the issuer's label from the name", () => {
  expect(toDisplayName("Example • Robinhood Token")).toBe("Example");
  expect(toDisplayName("Example")).toBe("Example");
});
