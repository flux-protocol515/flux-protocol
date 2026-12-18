import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import {
  coinbaseWallet,
  injectedWallet,
  metaMaskWallet,
  rainbowWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { DEPLOYMENTS, type Network } from "@flux/domain";
import { defineChain, http } from "viem";
import { createConfig } from "wagmi";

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

const connectors = connectorsForWallets(
  [{ groupName: "Wallets", wallets: [injectedWallet, metaMaskWallet, rainbowWallet, coinbaseWallet] }],
  { appName: "FLUX Protocol", projectId: "flux-protocol-evm" },
);

export function createWagmiConfig(network: Network) {
  const chain = buildRobinhoodChain(network);
  return createConfig({
    connectors,
    chains: [chain],
    transports: { [chain.id]: http(DEPLOYMENTS[network].robinhood.publicRpcUrl) },
    ssr: true,
  });
}
