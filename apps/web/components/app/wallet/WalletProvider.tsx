"use client";
import { useState, type ReactNode } from "react";
import { createDAppKit, DAppKitProvider } from "@mysten/dapp-kit-react";
import { SuiGrpcClient } from "@mysten/sui/grpc";
import { publicEnv } from "@/lib/public-env";
import { SUI_FULLNODE_URLS } from "@/lib/sui";

function createWalletKit() {
  const network = publicEnv.NEXT_PUBLIC_FLUX_NETWORK;
  return createDAppKit({
    networks: [network],
    defaultNetwork: network,
    createClient: (name) => new SuiGrpcClient({ network: name, baseUrl: SUI_FULLNODE_URLS[name] }),
  });
}

/** Sui wallet connection for the app, locked to the network this deployment runs on. */
export function WalletProvider({ children }: { children: ReactNode }) {
  const [walletKit] = useState(createWalletKit);
  return <DAppKitProvider dAppKit={walletKit}>{children}</DAppKitProvider>;
}
