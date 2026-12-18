// FLUX deployment network, selected with FLUX_NETWORK in .env.testnet / .env.mainnet.
export const NETWORKS = ["testnet", "mainnet"] as const;
export type Network = (typeof NETWORKS)[number];
