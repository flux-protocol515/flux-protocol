import { expect, it } from "vitest";
import { findLowWallets } from "./check-keeper-balance";

it("reports only wallets below their minimum", () => {
  const wallets = [
    { chain: "parent", balance: 10n, minimum: 10n },
    { chain: "robinhood", balance: 9n, minimum: 10n },
  ];
  expect(findLowWallets(wallets).map(({ chain }) => chain)).toEqual(["robinhood"]);
});
