import { describe, expect, it } from "vitest";
import { applySlippage, shortfallBps } from "./pricing";

describe("applySlippage", () => {
  it("lowers the quoted output and rounds down", () => {
    expect(applySlippage(5_000_000n, 50)).toBe(4_975_000n);
    expect(applySlippage(999n, 50)).toBe(994n);
    expect(applySlippage(5_000_000n, 0)).toBe(5_000_000n);
  });
});

describe("shortfallBps", () => {
  it("is zero at or above 1:1", () => {
    expect(shortfallBps(1_000_000n, 1_000_000n)).toBe(0);
    expect(shortfallBps(1_000_000n, 1_000_100n)).toBe(0);
  });

  it("rounds up and reports a badly priced pool", () => {
    expect(shortfallBps(1_000_000n, 999_999n)).toBe(1);
    expect(shortfallBps(1_000_000n, 28_689n)).toBe(9_714);
  });
});
