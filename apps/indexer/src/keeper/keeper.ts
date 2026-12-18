import { DEPLOYMENTS, type NetworkDeployment } from "@flux/domain";
import type { IndexerEnv } from "@flux/config/server";
import { createParentChainClient, type ParentChainClient } from "@flux/providers";
import {
  createPublicClient,
  createWalletClient,
  getAddress,
  http,
  type Account,
  type Address,
  type Chain,
  type Hex,
  type PublicClient,
  type Transport,
  type WalletClient,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

export type Keeper = {
  deployment: NetworkDeployment;
  parentChain: ParentChainClient;
  wallet: WalletClient<Transport, Chain, Account>;
  robinhood: PublicClient;
  forwarderFactory: Address;
};

/** Returns null when the keeper is not configured; the indexer then only tracks statuses. */
export function createKeeper(env: IndexerEnv): Keeper | null {
  const { FLUX_NETWORK: network, PARENT_CHAIN_RPC_URL, FORWARDER_FACTORY_ADDRESS, KEEPER_PRIVATE_KEY } = env;
  if (!PARENT_CHAIN_RPC_URL || !FORWARDER_FACTORY_ADDRESS || !KEEPER_PRIVATE_KEY) return null;
  const deployment = DEPLOYMENTS[network];
  const parentChain = createParentChainClient(network, PARENT_CHAIN_RPC_URL);
  return {
    deployment,
    parentChain,
    wallet: createWalletClient({
      account: privateKeyToAccount(KEEPER_PRIVATE_KEY as Hex),
      chain: parentChain.chain,
      transport: http(PARENT_CHAIN_RPC_URL),
    }),
    robinhood: createPublicClient({ transport: http(env.RH_RPC_URL ?? deployment.robinhood.publicRpcUrl) }),
    forwarderFactory: getAddress(FORWARDER_FACTORY_ADDRESS),
  };
}
