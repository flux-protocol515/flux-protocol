import type { Network } from "./network";

// Public on-chain identifiers per network. Only values copied from official docs live here;
// RPC URLs with API keys stay in env files.
// Sources: docs.robinhood.com/chain/connecting,
// developers.circle.com/cctp/references/contract-addresses, /stablecoins/usdc-contract-addresses,
// docs.paxos.com/guides/path/supported-networks, developers.uniswap.org/contracts/v3/reference/deployments,
// docs.chain.link/data-feeds (feed directory). The stock beacon was read from the tokens on chain.

export type EvmAddress = `0x${string}`;

export type RobinhoodDeployment = {
  chainId: number;
  explorerUrl: string;
  /** Rate-limited public endpoint; use a keyed provider in production. */
  publicRpcUrl: string;
  /** The L1 that settles Robinhood Chain (Ethereum or Sepolia). */
  parentChainId: number;
  /** Global Dollar issued by Paxos on Robinhood Chain. */
  usdg: EvmAddress;
  /** Null where no stock tokens exist. */
  stocks: StocksDeployment | null;
};

/**
 * Infrastructure around stock tokens. The stocks themselves are never listed in code: they are
 * discovered from these sources and stored in the database.
 */
export type StocksDeployment = {
  /** Beacon behind every genuine stock token. Copies with the same ticker use another one. */
  tokenBeacon: EvmAddress;
  uniswapFactory: EvmAddress;
  quoterV2: EvmAddress;
  /** Public token lists, used to find candidate addresses while Robinhood's API is down. */
  tokenListUrls: readonly string[];
  priceFeedDirectoryUrl: string;
  /** Directory of US exchange listings, used to name a stock in price charts. */
  listingUrls: readonly string[];
  /** Robinhood's public API: its stock tokens with their logos, and the share prices behind them. */
  stockTokenApiUrl: string;
  /** Price history of the pools on this network. */
  marketDataUrl: string;
  /** Company logos as `<ticker>.png`, for stocks whose logo Robinhood does not have. */
  logoBaseUrl: string;
};

/** Uniswap v3 on the parent chain: the USDC/USDG swap, and the ETH price for the keeper fee. */
export type UniswapDeployment = {
  quoterV2: EvmAddress;
  /** USDC/USDG pool fee in hundredths of a basis point. */
  poolFee: number;
  weth: EvmAddress;
  /** WETH/USDC pool fee in hundredths of a basis point. */
  wethPoolFee: number;
};

/** Paxos PATH: burns USDG on the parent chain and mints it on Robinhood Chain. */
export type PathDeployment = {
  messenger: EvmAddress;
  robinhoodMessenger: EvmAddress;
  apiUrl: string;
};

/** PATH's own identifiers, the same on testnet and mainnet. */
export const PATH_IDS = {
  ethereumChainId: 1,
  robinhoodChainId: 8,
  robinhoodNetwork: "ROBINHOOD",
  usdgAssetDomain: 3,
} as const;

export type CctpEvmDeployment = {
  tokenMessengerV2: EvmAddress;
  messageTransmitterV2: EvmAddress;
};

/** CCTP V2 on Sui (domain 8). Source: developers.circle.com/cctp/references/sui-packages */
export type CctpSuiDeployment = {
  tokenMessengerMinterPackage: string;
  tokenMessengerMinterState: string;
  messageTransmitterPackage: string;
  messageTransmitterState: string;
  /** Table inside the message transmitter state that lists every message already received. */
  usedNoncesTable: string;
  stablecoinHandlerPackage: string;
  stablecoinHandlerState: string;
  usdcTreasury: string;
};

export const CCTP_DOMAINS = { ethereum: 0, sui: 8 } as const;

export type NetworkDeployment = {
  /** Circle-native USDC coin type on Sui. */
  suiUsdcCoinType: string;
  /** Circle-native USDC on the Robinhood parent chain (Ethereum / Sepolia). */
  parentChainUsdc: EvmAddress;
  /** USDG on the Robinhood parent chain. */
  parentChainUsdg: EvmAddress;
  robinhood: RobinhoodDeployment;
  uniswap: UniswapDeployment;
  path: PathDeployment;
  /** CCTP V2 contracts on the Robinhood parent chain (Ethereum / Sepolia, domain 0). */
  cctpParentChain: CctpEvmDeployment;
  cctpSui: CctpSuiDeployment;
  /** Circle attestation service (Iris). */
  irisApiUrl: string;
};

export const DEPLOYMENTS: Record<Network, NetworkDeployment> = {
  testnet: {
    suiUsdcCoinType: "0xa1ec7fc00a6f40db9693ad1415d0c193ad3906494428cf252621037bd7117e29::usdc::USDC",
    parentChainUsdc: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    parentChainUsdg: "0xfBb2A78CceEb415b00300925e464C3E44E6e06b0",
    robinhood: {
      chainId: 46630,
      explorerUrl: "https://explorer.testnet.chain.robinhood.com",
      publicRpcUrl: "https://rpc.testnet.chain.robinhood.com",
      parentChainId: 11155111,
      usdg: "0x7E955252E15c84f5768B83c41a71F9eba181802F",
      stocks: null,
    },
    uniswap: {
      quoterV2: "0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3",
      poolFee: 100,
      weth: "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14",
      wethPoolFee: 500,
    },
    path: {
      messenger: "0x387fFEF45bA169a9B0C6700f13683CFf2ea66570",
      robinhoodMessenger: "0x2834bC0939f3BCdE1D38433EF3A16bFEA127574c",
      apiUrl: "https://api.sandbox.paxos.com",
    },
    cctpParentChain: {
      tokenMessengerV2: "0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA",
      messageTransmitterV2: "0xE737e5cEBEEBa77EFE34D4aa090756590b1CE275",
    },
    cctpSui: {
      tokenMessengerMinterPackage: "0x267d3c0cb776eace2840f27e4d33da9c6d952f9749403f1fe6579f4962ed3c64",
      tokenMessengerMinterState: "0x72cb55cd14d01e6361386d6ea93eecda9fa1efc3c202b8dd69c1e4683e4c0ca0",
      messageTransmitterPackage: "0xe9678cd42a81886e18e21361088071f275105636a4d3751e1d7f255211f73bbe",
      messageTransmitterState: "0xfee3a2b47f9ef2de2405fc63d79194307945f8ea768815cfc46083bc20fbe6ed",
      usedNoncesTable: "0xd38e335fa1d09bcaffaa3ee72e31c88c19c0a223aa7717e31b51ae8d948ffa86",
      stablecoinHandlerPackage: "0xbe8479044396a45e07de2c7f14789c35b8338406eebc53b2527da56839a91561",
      stablecoinHandlerState: "0xfbd9c0517c4f0e1817445ee2be598806e3c392a465d7e3d773d1055f3f0eed32",
      usdcTreasury: "0x7170137d4a6431bf83351ac025baf462909bffe2877d87716374fb42b9629ebe",
    },
    irisApiUrl: "https://iris-api-sandbox.circle.com",
  },
  mainnet: {
    suiUsdcCoinType: "0xdba34672e30cb065b1f93e3ab55318768fd6fef66c15942c9f7cb846e2f900e7::usdc::USDC",
    parentChainUsdc: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    parentChainUsdg: "0xe343167631d89B6Ffc58B88d6b7fB0228795491D",
    robinhood: {
      chainId: 4663,
      explorerUrl: "https://robinhoodchain.blockscout.com",
      publicRpcUrl: "https://rpc.mainnet.chain.robinhood.com",
      parentChainId: 1,
      usdg: "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168",
      stocks: {
        tokenBeacon: "0xe10b6f6B275de231345c20D14Ab812db62151b00",
        uniswapFactory: "0x1f7d7550B1b028f7571E69A784071F0205FD2EfA",
        quoterV2: "0x33e885eD0Ec9bF04EcfB19341582aADCb4c8A9E7",
        tokenListUrls: ["https://tokens.uniswap.org", "https://tokens.coingecko.com/robinhood/all.json"],
        priceFeedDirectoryUrl: "https://reference-data-directory.vercel.app/feeds-robinhood-mainnet.json",
        listingUrls: [
          "https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqlisted.txt",
          "https://www.nasdaqtrader.com/dynamic/SymDir/otherlisted.txt",
        ],
        stockTokenApiUrl: "https://api.robinhood.com/rhj",
        marketDataUrl: "https://api.geckoterminal.com/api/v2/networks/robinhood",
        logoBaseUrl: "https://financialmodelingprep.com/image-stock/",
      },
    },
    uniswap: {
      quoterV2: "0x61fFE014bA17989E743c5F6cB21bF9697530B21e",
      poolFee: 100,
      weth: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
      wethPoolFee: 500,
    },
    path: {
      messenger: "0x40D16A860e295fb4E096Cdb5e99C32721194add4",
      robinhoodMessenger: "0xB1d84E3fE81Ed394677FDa105bF966288287d656",
      apiUrl: "https://api.paxos.com",
    },
    cctpParentChain: {
      tokenMessengerV2: "0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d",
      messageTransmitterV2: "0x81D40F21F12A8F0E3252Bccb954D722d4c464B64",
    },
    cctpSui: {
      tokenMessengerMinterPackage: "0xeb14978abfe93a37c5d5bf86a0623b923553a5f0e794daac7724f1e2fdbfb830",
      tokenMessengerMinterState: "0x06fb166941cd7bc095edc019d054a753ec3f1e4c25f28f2ecc4a6cfa0a9b1167",
      messageTransmitterPackage: "0x16bcfcfc465f96281663a344641c017de84529370e11aa3879d0dce43ad6db87",
      messageTransmitterState: "0x0c067f7d325e5b60e3179712e7783534ba1556cbb3d359d8161497e37689230c",
      usedNoncesTable: "0xbba37efd54bae90f23dd707f8189970c7c80d9fc36aa15d2d48afa61a14fc338",
      stablecoinHandlerPackage: "0x185ed207c4d64fc594882ab927f9f3c6ff957aad03df8a731ba64378faeeb2bf",
      stablecoinHandlerState: "0xa32de8a6dd0178fb05f662929d55cddb69a25c26bde4b83f89e36d17ead94c41",
      usdcTreasury: "0x57d6725e7a8b49a7b2a612f6bd66ab5f39fc95332ca48be421c3229d514a6de7",
    },
    irisApiUrl: "https://iris-api.circle.com",
  },
};
