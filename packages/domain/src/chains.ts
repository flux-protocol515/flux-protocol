// Chains known to FLUX. Per-network details (chain id, RPC, explorer) live in
// @flux/config instead, because they differ between testnet and mainnet.
export const CHAIN_IDS = ["sui", "robinhood"] as const;
export type ChainId = (typeof CHAIN_IDS)[number];

export type ChainKind = "move" | "evm";

export type Chain = {
  id: ChainId;
  name: string;
  kind: ChainKind;
  role: "source" | "destination";
};

export const CHAINS: readonly Chain[] = [
  { id: "sui", name: "Sui", kind: "move", role: "source" },
  { id: "robinhood", name: "Robinhood Chain", kind: "evm", role: "destination" },
];

export function isChainId(value: string): value is ChainId {
  return (CHAIN_IDS as readonly string[]).includes(value);
}
