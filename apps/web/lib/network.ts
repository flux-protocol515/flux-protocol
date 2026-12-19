import { DEPLOYMENTS, type Network } from "@flux/domain";
import { publicEnv } from "./public-env";

export type NetworkConfig = {
  network: Network;
  apiUrl: string;
  suiExplorerUrl: string;
  rhExplorerUrl: string;
};

const NETWORK_API_URLS: Record<Network, string | undefined> = {
  testnet: publicEnv.NEXT_PUBLIC_TESTNET_API_URL,
  mainnet: publicEnv.NEXT_PUBLIC_MAINNET_API_URL,
};

const SUI_EXPLORER_OVERRIDES: Record<Network, string | undefined> = {
  testnet: publicEnv.NEXT_PUBLIC_TESTNET_SUI_EXPLORER_URL,
  mainnet: publicEnv.NEXT_PUBLIC_MAINNET_SUI_EXPLORER_URL,
};

const RH_EXPLORER_OVERRIDES: Record<Network, string | undefined> = {
  testnet: publicEnv.NEXT_PUBLIC_TESTNET_RH_EXPLORER_URL,
  mainnet: publicEnv.NEXT_PUBLIC_MAINNET_RH_EXPLORER_URL,
};

export function resolveApiUrl(network: Network): string | undefined {
  const specific = NETWORK_API_URLS[network];
  if (specific) return specific;
  if (network === publicEnv.NEXT_PUBLIC_FLUX_NETWORK) return publicEnv.NEXT_PUBLIC_API_URL;
  return undefined;
}

export const isNetworkAvailable = (network: Network): boolean => Boolean(resolveApiUrl(network));

export function getNetworkConfig(network: Network): NetworkConfig {
  const fallback = network === publicEnv.NEXT_PUBLIC_FLUX_NETWORK ? publicEnv : undefined;
  return {
    network,
    apiUrl: resolveApiUrl(network) ?? publicEnv.NEXT_PUBLIC_API_URL,
    suiExplorerUrl:
      SUI_EXPLORER_OVERRIDES[network] ??
      fallback?.NEXT_PUBLIC_SUI_EXPLORER_URL ??
      `https://suiscan.xyz/${network}`,
    rhExplorerUrl:
      RH_EXPLORER_OVERRIDES[network] ??
      fallback?.NEXT_PUBLIC_RH_EXPLORER_URL ??
      DEPLOYMENTS[network].robinhood.explorerUrl,
  };
}

let activeNetwork: Network = publicEnv.NEXT_PUBLIC_FLUX_NETWORK;

export const getActiveNetwork = (): Network => activeNetwork;
export const setActiveNetwork = (network: Network) => {
  activeNetwork = network;
};
export const getActiveNetworkConfig = (): NetworkConfig => getNetworkConfig(activeNetwork);
