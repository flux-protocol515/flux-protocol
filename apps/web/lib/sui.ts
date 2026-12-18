import type { Network } from "@flux/domain";

/** Public Sui fullnodes (no API key). Wallets execute transactions; the app only reads. */
export const SUI_FULLNODE_URLS: Record<Network, string> = {
  testnet: "https://fullnode.testnet.sui.io:443",
  mainnet: "https://fullnode.mainnet.sui.io:443",
};

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
