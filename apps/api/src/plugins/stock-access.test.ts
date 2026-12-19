import { describe, expect, it } from "vitest";
import { assertStockAccess } from "./stock-access";

const secret = "s".repeat(32);
const env = { STOCK_BLOCKED_COUNTRIES: ["US"], STOCK_EDGE_SECRET: secret };
const visit = (country?: string, given: string = secret) => ({
  headers: { "x-flux-edge-secret": given, ...(country === undefined ? {} : { "x-flux-country": country }) },
});

describe("assertStockAccess", () => {
  it("lets an allowed country through", () => {
    expect(() => assertStockAccess(visit("ID"), env)).not.toThrow();
  });

  it.each(["US", "XX", "T1", "", "us", "ID,US", undefined])("refuses country %j", (country) => {
    expect(() => assertStockAccess(visit(country), env)).toThrow("region");
  });

  it("ignores a country that our proxy did not report, and stays closed without settings", () => {
    expect(() => assertStockAccess(visit("ID", "wrong"), env)).toThrow("not available");
    const unset = { STOCK_BLOCKED_COUNTRIES: undefined, STOCK_EDGE_SECRET: undefined };
    expect(() => assertStockAccess(visit("ID"), unset)).toThrow("not available");
  });
});
