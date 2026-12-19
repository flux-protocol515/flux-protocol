import { expect, it } from "vitest";
import { getAddress } from "viem";
import { withRegistered } from "./stock-sources";

it("keeps registered stocks and looks at each token once", () => {
  const a = `0x${"ab".repeat(20)}`;
  const b = `0x${"cd".repeat(20)}`;
  expect(withRegistered([getAddress(a)], [a, b])).toEqual([getAddress(a), getAddress(b)]);
});
