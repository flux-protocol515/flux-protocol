import type { SuiGrpcClient } from "@mysten/sui/grpc";
import { DEPLOYMENTS, type Network, type NetworkDeployment } from "@flux/domain";
import type { Address, Chain, PublicClient, Transport } from "viem";

export type ParentChainClient = PublicClient<Transport, Chain>;

export type CctpPathConfig = {
  network: Network;
  sui: SuiGrpcClient;
  /** Client for the Robinhood parent chain (Sepolia on testnet, Ethereum on mainnet). */
  parentChain: ParentChainClient;
  forwarderFactory: Address;
  reverseForwarderFactory?: Address;
  now?: () => Date;
};

export type CctpPathContext = CctpPathConfig & { deployment: NetworkDeployment; now: () => Date };

export function createContext(config: CctpPathConfig): CctpPathContext {
  return { ...config, deployment: DEPLOYMENTS[config.network], now: config.now ?? (() => new Date()) };
}
