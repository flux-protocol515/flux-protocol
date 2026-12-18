import { SuiGrpcClient } from "@mysten/sui/grpc";
import type { Network } from "@flux/domain";
import { createPublicClient, getAddress, http } from "viem";
import { mainnet, sepolia } from "viem/chains";
import { createCctpPathProvider, type ParentChainClient } from "./cctp-path";
import type { CrossChainProvider } from "./types";

/** The env values the adapters need. Matches the shape loaded by @flux/config/server. */
export type ProviderEnv = {
  FLUX_NETWORK: Network;
  SUI_RPC_URL?: string;
  PARENT_CHAIN_RPC_URL?: string;
  FORWARDER_FACTORY_ADDRESS?: string;
  REVERSE_FORWARDER_FACTORY_ADDRESS?: string;
};

const PARENT_CHAINS = { testnet: sepolia, mainnet } as const;

export function createParentChainClient(network: Network, rpcUrl: string): ParentChainClient {
  return createPublicClient({ chain: PARENT_CHAINS[network], transport: http(rpcUrl) });
}

/** Builds every adapter whose configuration is complete. Missing config means "not offered". */
export function createProvidersFromEnv(env: ProviderEnv): CrossChainProvider[] {
  const {
    FLUX_NETWORK: network,
    SUI_RPC_URL,
    PARENT_CHAIN_RPC_URL,
    FORWARDER_FACTORY_ADDRESS,
    REVERSE_FORWARDER_FACTORY_ADDRESS,
  } = env;
  if (!SUI_RPC_URL || !PARENT_CHAIN_RPC_URL || !FORWARDER_FACTORY_ADDRESS) return [];
  return [
    createCctpPathProvider({
      network,
      sui: new SuiGrpcClient({ network, baseUrl: SUI_RPC_URL }),
      parentChain: createParentChainClient(network, PARENT_CHAIN_RPC_URL),
      forwarderFactory: getAddress(FORWARDER_FACTORY_ADDRESS),
      reverseForwarderFactory: REVERSE_FORWARDER_FACTORY_ADDRESS
        ? getAddress(REVERSE_FORWARDER_FACTORY_ADDRESS)
        : undefined,
    }),
  ];
}
