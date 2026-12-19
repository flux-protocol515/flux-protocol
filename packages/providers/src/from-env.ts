import { SuiGrpcClient } from "@mysten/sui/grpc";
import { DEPLOYMENTS, type Network } from "@flux/domain";
import { createPublicClient, getAddress, http, type PublicClient } from "viem";
import { mainnet, sepolia } from "viem/chains";
import { createCctpPathProvider, type ParentChainClient } from "./cctp-path";
import type { CrossChainProvider } from "./types";

/** The env values the adapters need. Matches the shape loaded by @flux/config/server. */
export type ProviderEnv = {
  FLUX_NETWORK: Network;
  SUI_RPC_URL?: string;
  RH_RPC_URL?: string;
  PARENT_CHAIN_RPC_URL?: string;
  FORWARDER_FACTORY_ADDRESS?: string;
  REVERSE_FORWARDER_FACTORY_ADDRESS?: string;
  KEEPER_FEE_RECIPIENT?: string;
};

const PARENT_CHAINS = { testnet: sepolia, mainnet } as const;

export function createParentChainClient(network: Network, rpcUrl: string): ParentChainClient {
  return createPublicClient({ chain: PARENT_CHAINS[network], transport: http(rpcUrl) });
}

export function createRobinhoodClient(network: Network, rpcUrl?: string): PublicClient {
  return createPublicClient({ transport: http(rpcUrl ?? DEPLOYMENTS[network].robinhood.publicRpcUrl) });
}

/** Builds every adapter whose configuration is complete. Missing config means "not offered". */
export function createProvidersFromEnv(env: ProviderEnv): CrossChainProvider[] {
  const {
    FLUX_NETWORK: network,
    SUI_RPC_URL,
    PARENT_CHAIN_RPC_URL,
    FORWARDER_FACTORY_ADDRESS,
    REVERSE_FORWARDER_FACTORY_ADDRESS,
    KEEPER_FEE_RECIPIENT,
  } = env;
  if (!SUI_RPC_URL || !PARENT_CHAIN_RPC_URL || !FORWARDER_FACTORY_ADDRESS || !KEEPER_FEE_RECIPIENT) return [];
  return [
    createCctpPathProvider({
      network,
      sui: new SuiGrpcClient({ network, baseUrl: SUI_RPC_URL }),
      parentChain: createParentChainClient(network, PARENT_CHAIN_RPC_URL),
      robinhood: createRobinhoodClient(network, env.RH_RPC_URL),
      forwarderFactory: getAddress(FORWARDER_FACTORY_ADDRESS),
      reverseForwarderFactory: REVERSE_FORWARDER_FACTORY_ADDRESS
        ? getAddress(REVERSE_FORWARDER_FACTORY_ADDRESS)
        : undefined,
      feeRecipient: getAddress(KEEPER_FEE_RECIPIENT),
    }),
  ];
}
