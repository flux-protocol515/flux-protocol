import { getAddress, isAddress, type Address } from "viem";
import { z } from "zod";
import { fetchJson } from "./fetch-json";

const listSchema = z.object({
  tokens: z.array(z.object({ chainId: z.number(), address: z.string() })),
});

/** Every distinct token address the lists have for this chain. */
export function mergeCandidates(lists: readonly unknown[], chainId: number): Address[] {
  const addresses = lists
    .flatMap((list) => listSchema.parse(list).tokens)
    .filter((token) => token.chainId === chainId && isAddress(token.address, { strict: false }))
    .map((token) => getAddress(token.address));
  return [...new Set(addresses)];
}

/** Every list must answer: a missing one would look like its stocks had disappeared. */
export async function fetchCandidates(urls: readonly string[], chainId: number): Promise<Address[]> {
  return mergeCandidates(await Promise.all(urls.map(fetchJson)), chainId);
}
