import { DEPLOYMENTS, type NetworkDeployment } from "@flux/domain";
import type { IndexerEnv } from "@flux/config/server";
import {
  createParentChainClient,
  createRobinhoodClient,
  createSuiMinter,
  LEGACY_FACTORIES,
  type LegacyFactories,
  type ParentChainClient,
  type SuiMinter,
} from "@flux/providers";
import {
  createWalletClient,
  defineChain,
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
  robinhoodWallet: WalletClient<Transport, Chain, Account>;
  forwarderFactory: Address;
  /** Where transfers quoted before the keeper fee still have to go. */
  legacyFactories: LegacyFactories;
  /** Null when the Robinhood to Sui direction is not configured. */
  reverse: ReverseKeeper | null;
};

export type ReverseKeeper = { forwarderFactory: Address; suiMinter: SuiMinter };

/**
 * A missing Sui key does not switch the direction off: the steps on the parent chain have a
 * deadline (the Paxos authorization), while the mint on Sui can wait until the key is there.
 */
function createReverseKeeper(env: IndexerEnv): ReverseKeeper | null {
  const { REVERSE_FORWARDER_FACTORY_ADDRESS, SUI_RPC_URL, KEEPER_SUI_PRIVATE_KEY, FLUX_NETWORK } = env;
  if (!REVERSE_FORWARDER_FACTORY_ADDRESS || !SUI_RPC_URL) return null;
  return {
    forwarderFactory: getAddress(REVERSE_FORWARDER_FACTORY_ADDRESS),
    suiMinter: createSuiMinter({
      network: FLUX_NETWORK,
      rpcUrl: SUI_RPC_URL,
      privateKey: KEEPER_SUI_PRIVATE_KEY,
    }),
  };
}

/** Returns null when the keeper is not configured; the indexer then only tracks statuses. */
export function createKeeper(env: IndexerEnv): Keeper | null {
  const { FLUX_NETWORK: network, PARENT_CHAIN_RPC_URL, FORWARDER_FACTORY_ADDRESS, KEEPER_PRIVATE_KEY } = env;
  if (!PARENT_CHAIN_RPC_URL || !FORWARDER_FACTORY_ADDRESS || !KEEPER_PRIVATE_KEY) return null;
  const deployment = DEPLOYMENTS[network];
  const parentChain = createParentChainClient(network, PARENT_CHAIN_RPC_URL);
  const account = privateKeyToAccount(KEEPER_PRIVATE_KEY as Hex);
  const robinhood = createRobinhoodClient(network, env.RH_RPC_URL);
  const rhRpcUrl = env.RH_RPC_URL ?? deployment.robinhood.publicRpcUrl;
  const robinhoodChain = defineChain({
    id: deployment.robinhood.chainId,
    name: network === "mainnet" ? "Robinhood Chain" : "Robinhood Chain Testnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [rhRpcUrl] } },
  });
  return {
    deployment,
    parentChain,
    wallet: createWalletClient({
      account,
      chain: parentChain.chain,
      transport: http(PARENT_CHAIN_RPC_URL),
    }),
    robinhood,
    robinhoodWallet: createWalletClient({
      account,
      chain: robinhoodChain,
      transport: http(rhRpcUrl),
    }),
    forwarderFactory: getAddress(FORWARDER_FACTORY_ADDRESS),
    legacyFactories: LEGACY_FACTORIES[network],
    reverse: createReverseKeeper(env),
  };
}
