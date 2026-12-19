import { getAddress, isAddress, type Address } from "viem";
import { z } from "zod";
import { fetchJson } from "./fetch-json";

/** Where a stock token lives. Shared by every answer of Robinhood's stock token API. */
export const deploymentsSchema = z.array(z.object({ contractAddress: z.string(), chainId: z.number() }));

const responseSchema = z.object({
  assets: z.array(
    z.object({
      deployments: deploymentsSchema,
      // Left out when Robinhood cannot tell the company behind the token.
      logoUrl: z.string().nullish(),
      status: z.string(),
    }),
  ),
});

/** Logo of every active stock token on this chain, by address. Null for a token without a logo. */
export type RobinhoodAssets = Map<Address, string | null>;

export function parseRobinhoodAssets(body: unknown, chainId: number): RobinhoodAssets {
  const assets: RobinhoodAssets = new Map();
  for (const { deployments, logoUrl, status } of responseSchema.parse(body).assets) {
    const address = deployments.find((deployment) => deployment.chainId === chainId)?.contractAddress;
    if (status !== "ASSET_STATUS_ACTIVE" || !address || !isAddress(address, { strict: false })) continue;
    assets.set(getAddress(address), logoUrl || null);
  }
  return assets;
}

/** Robinhood's own list of its stock tokens. An empty one is an error, never "no stocks". */
export async function fetchRobinhoodAssets(baseUrl: string, chainId: number): Promise<RobinhoodAssets> {
  const assets = parseRobinhoodAssets(await fetchJson(`${baseUrl}/assets`), chainId);
  if (assets.size === 0) throw new Error("Robinhood listed no stock tokens for this chain");
  return assets;
}
