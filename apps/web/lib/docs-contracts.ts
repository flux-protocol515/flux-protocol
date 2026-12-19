import { DEPLOYMENTS, type Network } from "@flux/domain";

export type ContractRow = { name: string; address: string; href: string };
export type ContractGroup = { chain: string; rows: readonly ContractRow[] };

const ETHEREUM: Record<Network, { name: string; explorer: string }> = {
  mainnet: { name: "Ethereum", explorer: "https://etherscan.io" },
  testnet: { name: "Ethereum Sepolia", explorer: "https://sepolia.etherscan.io" },
};

const evmRows = (explorer: string) => (name: string, address: string) => ({
  name,
  address,
  href: `${explorer}/address/${address}`,
});

/** Tokens and third-party contracts of one network, taken from the deployments the app itself uses. */
export function contractGroups(network: Network): readonly ContractGroup[] {
  const { suiUsdcCoinType, parentChainUsdc, parentChainUsdg, robinhood, path, cctpParentChain, cctpSui } =
    DEPLOYMENTS[network];
  const sui = `https://suiscan.xyz/${network}`;
  const onEthereum = evmRows(ETHEREUM[network].explorer);
  const onRobinhood = evmRows(robinhood.explorerUrl);
  const cctpPackage = cctpSui.tokenMessengerMinterPackage;
  return [
    {
      chain: "Sui",
      rows: [
        { name: "USDC", address: suiUsdcCoinType, href: `${sui}/coin/${suiUsdcCoinType}` },
        { name: "Circle CCTP token messenger", address: cctpPackage, href: `${sui}/object/${cctpPackage}` },
      ],
    },
    {
      chain: ETHEREUM[network].name,
      rows: [
        onEthereum("USDC", parentChainUsdc),
        onEthereum("USDG", parentChainUsdg),
        onEthereum("Circle CCTP token messenger", cctpParentChain.tokenMessengerV2),
        onEthereum("Paxos PATH messenger", path.messenger),
      ],
    },
    {
      chain: "Robinhood Chain",
      rows: [
        onRobinhood("USDG", robinhood.usdg),
        onRobinhood("Paxos PATH messenger", path.robinhoodMessenger),
      ],
    },
  ];
}
