"use client";
import "@rainbow-me/rainbowkit/styles.css";
import { darkTheme, RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";
import { createWagmiConfig } from "@/lib/wagmi";
import { useNetwork } from "../NetworkProvider";

/** EVM wallet connection (RainbowKit + wagmi) synced to the active Robinhood Chain network. */
export function EvmWalletProvider({ children }: { children: ReactNode }) {
  const { network } = useNetwork();
  const [queryClient] = useState(() => new QueryClient());
  const config = useMemo(() => createWagmiConfig(network), [network]);

  return (
    <WagmiProvider key={network} config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={darkTheme({ accentColor: "#e5e5e5", accentColorForeground: "#111111" })}>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
