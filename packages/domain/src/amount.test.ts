import { describe, expect, it } from "vitest";
import { isBaseUnitAmount, isPositiveBaseUnitAmount, toBaseUnits } from "./amount";

describe("base unit amounts", () => {
  it("accepts only integers without decimals", () => {
    expect(isBaseUnitAmount("1000000")).toBe(true);
    expect(isBaseUnitAmount("1.5")).toBe(false);
    expect(isBaseUnitAmount("01")).toBe(false);
  });

  it("rejects zero for positive amounts", () => {
    expect(isPositiveBaseUnitAmount("0")).toBe(false);
  });
});

describe("toBaseUnits", () => {
  it("converts decimals into base units", () => {
    expect(toBaseUnits("12.5", 6)).toBe("12500000");
    expect(toBaseUnits("0.000001", 6)).toBe("1");
    expect(toBaseUnits("7", 6)).toBe("7000000");
  });

  it("rejects malformed input and extra precision instead of rounding", () => {
    expect(toBaseUnits("1.0000001", 6)).toBeNull();
    expect(toBaseUnits("abc", 6)).toBeNull();
    expect(toBaseUnits("-1", 6)).toBeNull();
  });
});
