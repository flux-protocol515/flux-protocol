import { describe, expect, it } from "vitest";
import { stockQuoteRequestSchema } from "./validation";

const body = (recipient: string) => ({
  assetId: "6f1c1f5e-3b1a-4c55-9d0e-2f4f7f0f8a11",
  amount: "1",
  sender: `0x${"a".repeat(64)}`,
  recipient,
});

describe("stock quote recipient", () => {
  it.each(["0", "1", "2", "64"])("refuses the reserved address 0x…%s", (tail) => {
    expect(stockQuoteRequestSchema.safeParse(body(`0x${tail.padStart(40, "0")}`)).success).toBe(false);
  });

  it("accepts a normal address", () => {
    expect(stockQuoteRequestSchema.safeParse(body(`0x${"b".repeat(40)}`)).success).toBe(true);
  });
});
