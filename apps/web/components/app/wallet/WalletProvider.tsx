"use client";
import { useMemo, type ReactNode } from "react";
import { createDAppKit, DAppKitProvider } from "@mysten/dapp-kit-react";
import { SuiGrpcClient } from "@mysten/sui/grpc";
import type { Network } from "@flux/domain";
import { SUI_FULLNODE_URLS } from "@/lib/sui";
import { useNetwork } from "../NetworkProvider";

function createWalletKit(network: Network) {
  return createDAppKit({
    networks: [network],
    defaultNetwork: network,
    createClient: (name) => new SuiGrpcClient({ network: name, baseUrl: SUI_FULLNODE_URLS[name] }),
  });
}

/** Sui wallet connection for the app, synced to the active network selection. */
export function WalletProvider({ children }: { children: ReactNode }) {
  const { network } = useNetwork();
  const walletKit = useMemo(() => createWalletKit(network), [network]);
  return (
    <DAppKitProvider key={network} dAppKit={walletKit}>
      {children}
    </DAppKitProvider>
  );
}
