import { DEPLOYMENTS } from "@flux/domain";
import { publicEnv } from "./public-env";

// Explorer links. Both explorers use the common /tx/<hash> path (EIP-3091 style).
const network = publicEnv.NEXT_PUBLIC_FLUX_NETWORK;

const SUI_EXPLORER_DEFAULTS = {
  testnet: "https://suiscan.xyz/testnet",
  mainnet: "https://suiscan.xyz/mainnet",
} as const;

const suiBase = publicEnv.NEXT_PUBLIC_SUI_EXPLORER_URL ?? SUI_EXPLORER_DEFAULTS[network];
const robinhoodBase = publicEnv.NEXT_PUBLIC_RH_EXPLORER_URL ?? DEPLOYMENTS[network].robinhood.explorerUrl;

const join = (base: string, path: string) => `${base.replace(/\/+$/, "")}${path}`;

export const explorerTxUrl = {
  sui: (digest: string) => join(suiBase, `/tx/${encodeURIComponent(digest)}`),
  robinhood: (hash: string) => join(robinhoodBase, `/tx/${encodeURIComponent(hash)}`),
};
