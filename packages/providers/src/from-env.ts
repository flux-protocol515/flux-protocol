import { SuiGrpcClient } from "@mysten/sui/grpc";
import { DEPLOYMENTS, type Network } from "@flux/domain";
import { createPublicClient, defineChain, getAddress, http, type PublicClient } from "viem";
import { mainnet, sepolia } from "viem/chains";
import { createCctpPathProvider, type CctpPathConfig, type ParentChainClient } from "./cctp-path";
import {
  createMarketData,
  createSharePriceReader,
  createStockQuoter,
  createStockSellQuoter,
  type MarketData,
  type SharePriceReader,
  type StockQuoter,
  type StockSellQuoter,
  type StocksContext,
} from "./stocks";
import type { CrossChainProvider } from "./types";

/** The env values the adapters need. Matches the shape loaded by @flux/config/server. */
export type ProviderEnv = {
  FLUX_NETWORK: Network;
  SUI_RPC_URL?: string;
  RH_RPC_URL?: string;
  PARENT_CHAIN_RPC_URL?: string;
  FORWARDER_FACTORY_ADDRESS?: string;
  REVERSE_FORWARDER_FACTORY_ADDRESS?: string;
  STOCK_RECEIVER_FACTORY_ADDRESS?: string;
  STOCK_SELL_ROUTER_ADDRESS?: string;
  KEEPER_FEE_RECIPIENT?: string;
};

const PARENT_CHAINS = { testnet: sepolia, mainnet } as const;

export function createParentChainClient(network: Network, rpcUrl: string): ParentChainClient {
  return createPublicClient({ chain: PARENT_CHAINS[network], transport: http(rpcUrl) });
}

export function createRobinhoodClient(network: Network, rpcUrl?: string): PublicClient {
  return createPublicClient({ transport: http(rpcUrl ?? DEPLOYMENTS[network].robinhood.publicRpcUrl) });
}

function cctpPathConfig(env: ProviderEnv): CctpPathConfig | null {
  const {
    FLUX_NETWORK: network,
    SUI_RPC_URL,
    PARENT_CHAIN_RPC_URL,
    FORWARDER_FACTORY_ADDRESS,
    REVERSE_FORWARDER_FACTORY_ADDRESS,
    KEEPER_FEE_RECIPIENT,
  } = env;
  if (!SUI_RPC_URL || !PARENT_CHAIN_RPC_URL || !FORWARDER_FACTORY_ADDRESS || !KEEPER_FEE_RECIPIENT)
    return null;
  return {
    network,
    sui: new SuiGrpcClient({ network, baseUrl: SUI_RPC_URL }),
    parentChain: createParentChainClient(network, PARENT_CHAIN_RPC_URL),
    robinhood: createRobinhoodClient(network, env.RH_RPC_URL),
    forwarderFactory: getAddress(FORWARDER_FACTORY_ADDRESS),
    reverseForwarderFactory: REVERSE_FORWARDER_FACTORY_ADDRESS
      ? getAddress(REVERSE_FORWARDER_FACTORY_ADDRESS)
      : undefined,
    feeRecipient: getAddress(KEEPER_FEE_RECIPIENT),
  };
}

/** Builds every adapter whose configuration is complete. Missing config means "not offered". */
export function createProvidersFromEnv(env: ProviderEnv): CrossChainProvider[] {
  const config = cctpPathConfig(env);
  return config ? [createCctpPathProvider(config)] : [];
}

/** Multicall3 lives at the same address on every chain, Robinhood Chain included. */
const MULTICALL3 = "0xcA11bde05977b3631167028862bE2a173976CA11";

/** The registry reads thousands of values, so calls made at the same time share one request. */
function createBatchingClient(network: Network, rpcUrl?: string): PublicClient {
  const { chainId, publicRpcUrl } = DEPLOYMENTS[network].robinhood;
  const url = rpcUrl ?? publicRpcUrl;
  const chain = defineChain({
    id: chainId,
    name: "Robinhood Chain",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [url] } },
    contracts: { multicall3: { address: MULTICALL3 } },
  });
  const transport = http(url, { retryCount: 5, retryDelay: 1_000 });
  return createPublicClient({ chain, transport, batch: { multicall: { batchSize: 4_096, wait: 16 } } });
}

/** Null on networks without stock tokens. */
export function createStocksContext(env: ProviderEnv): StocksContext | null {
  const { stocks, usdg } = DEPLOYMENTS[env.FLUX_NETWORK].robinhood;
  return stocks && { stocks, usdg, robinhood: createBatchingClient(env.FLUX_NETWORK, env.RH_RPC_URL) };
}

/** Null on networks without stock tokens. */
export function createSharePriceReaderFromEnv(env: ProviderEnv): SharePriceReader | null {
  const context = createStocksContext(env);
  return context && createSharePriceReader(context, DEPLOYMENTS[env.FLUX_NETWORK].robinhood.chainId);
}

/** Null on networks without stock tokens. */
export function createMarketDataFromEnv({
  FLUX_NETWORK,
}: Pick<ProviderEnv, "FLUX_NETWORK">): MarketData | null {
  const { stocks } = DEPLOYMENTS[FLUX_NETWORK].robinhood;
  return stocks && createMarketData(stocks.marketDataUrl);
}

/** Null until the stock receiver factory and the transfer route are both configured. */
export function createStockQuoterFromEnv(env: ProviderEnv): StockQuoter | null {
  const config = cctpPathConfig(env);
  const stocks = createStocksContext(env);
  if (!config || !stocks || !env.STOCK_RECEIVER_FACTORY_ADDRESS) return null;
  return createStockQuoter({ ...config, stocks, factory: getAddress(env.STOCK_RECEIVER_FACTORY_ADDRESS) });
}

/** Null until the sell router and the reverse transfer route are both configured. */
export function createStockSellQuoterFromEnv(env: ProviderEnv): StockSellQuoter | null {
  const config = cctpPathConfig(env);
  const stocks = createStocksContext(env);
  if (!config || !config.reverseForwarderFactory || !stocks || !env.STOCK_SELL_ROUTER_ADDRESS) return null;
  return createStockSellQuoter({
    ...config,
    stocks,
    sellRouter: getAddress(env.STOCK_SELL_ROUTER_ADDRESS),
  });
}
