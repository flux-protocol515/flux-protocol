import { describe, expect, it } from "vitest";
import { hashPayload } from "./payload-hash";

describe("hashPayload", () => {
  it("ignores key order and undefined values", () => {
    expect(hashPayload({ a: 1, b: { c: [1, 2], d: undefined } })).toBe(
      hashPayload({ b: { c: [1, 2] }, a: 1 }),
    );
  });

  it("changes when a value changes", () => {
    expect(hashPayload({ amount: "1" })).not.toBe(hashPayload({ amount: "2" }));
  });
});
