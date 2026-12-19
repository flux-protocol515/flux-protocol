import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import { injectedWallet, walletConnectWallet } from "@rainbow-me/rainbowkit/wallets";
import { DEPLOYMENTS, type Network } from "@flux/domain";
import { defineChain, http } from "viem";
import { createConfig, injected } from "wagmi";
import { publicEnv } from "./public-env";

function buildRobinhoodChain(network: Network) {
  const rh = DEPLOYMENTS[network].robinhood;
  return defineChain({
    id: rh.chainId,
    name: network === "mainnet" ? "Robinhood Chain" : "Robinhood Chain Testnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [rh.publicRpcUrl] } },
    blockExplorers: { default: { name: "Explorer", url: rh.explorerUrl } },
    testnet: network === "testnet",
  });
}

const projectId = publicEnv.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
const connectors = projectId
  ? connectorsForWallets([{ groupName: "Wallets", wallets: [injectedWallet, walletConnectWallet] }], {
      appName: "FLUX Protocol",
      projectId,
    })
  : [injected()];

export function createWagmiConfig(network: Network) {
  const chain = buildRobinhoodChain(network);
  return createConfig({
    connectors,
    chains: [chain],
    transports: { [chain.id]: http(DEPLOYMENTS[network].robinhood.publicRpcUrl) },
    ssr: true,
  });
}
