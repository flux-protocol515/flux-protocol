import { afterEach, describe, expect, it, vi } from "vitest";
import { getAddress } from "viem";
import { fetchRobinhoodAssets, parseRobinhoodAssets } from "./robinhood-assets";

const CHAIN = 4663;
const A = `0x${"ab".repeat(20)}`;
const B = `0x${"cd".repeat(20)}`;
const LOGO = `https://cdn.robinhood.com/ncw_assets/logos/${A}.png`;

/** Shaped like the documented response. */
const asset = (contractAddress: string, change: object = {}) => ({
  tokenSymbol: "AAA",
  deployments: [{ contractAddress, chainId: CHAIN }],
  currentMultiplier: "1.000000000000000000",
  logoUrl: LOGO,
  status: "ASSET_STATUS_ACTIVE",
  ...change,
});

describe("Robinhood assets", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("finds logos by address, whatever its upper and lower case", () => {
    const assets = parseRobinhoodAssets({ assets: [asset(A), asset(B, { logoUrl: undefined })] }, CHAIN);
    expect([...assets]).toEqual([
      [getAddress(A), LOGO],
      [getAddress(B), null],
    ]);
  });

  it("leaves out inactive tokens, other chains and broken addresses", () => {
    const body = {
      assets: [
        asset(A, { status: "ASSET_STATUS_INACTIVE" }),
        asset(A, { deployments: [{ contractAddress: A, chainId: 1 }] }),
        asset("0x12"),
      ],
    };
    expect(parseRobinhoodAssets(body, CHAIN).size).toBe(0);
  });

  it("treats an empty list as a failure", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve(Response.json({ assets: [] })));
    await expect(fetchRobinhoodAssets("https://stocks.test", CHAIN)).rejects.toThrow("no stock tokens");
  });
});
