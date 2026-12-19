import type { SuiGrpcClient } from "@mysten/sui/grpc";
import { DEPLOYMENTS, type Network, type NetworkDeployment } from "@flux/domain";
import type { Address, Chain, PublicClient, Transport } from "viem";

export type ParentChainClient = PublicClient<Transport, Chain>;

export type CctpPathConfig = {
  network: Network;
  sui: SuiGrpcClient;
  /** Client for the Robinhood parent chain (Sepolia on testnet, Ethereum on mainnet). */
  parentChain: ParentChainClient;
  /** Robinhood Chain, where reverse transfers start. */
  robinhood: PublicClient;
  forwarderFactory: Address;
  reverseForwarderFactory?: Address;
  /** Receives the keeper fee on the parent chain, normally the keeper's own address. */
  feeRecipient: Address;
  now?: () => Date;
};

export type CctpPathContext = CctpPathConfig & { deployment: NetworkDeployment; now: () => Date };

export function createContext(config: CctpPathConfig): CctpPathContext {
  return { ...config, deployment: DEPLOYMENTS[config.network], now: config.now ?? (() => new Date()) };
}
