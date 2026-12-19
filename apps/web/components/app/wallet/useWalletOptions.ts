"use client";
import { useEffect, useState } from "react";
import { useWallets } from "@mysten/dapp-kit-react";
import { useConnectors, type Connector } from "wagmi";
import { useNetwork } from "../NetworkProvider";

type SuiWallet = ReturnType<typeof useWallets>[number];

export type WalletOption = {
  id: string;
  name: string;
  icon?: string;
  sui?: SuiWallet;
  evm?: Connector;
};

function mergeWallets(suiWallets: SuiWallet[], evmWallets: Connector[]): WalletOption[] {
  const options = new Map<string, WalletOption>();
  for (const sui of suiWallets) {
    const id = sui.name.trim().toLowerCase();
    options.set(id, { id, name: sui.name, icon: sui.icon, sui });
  }
  for (const evm of evmWallets) {
    const name = evm.id === "injected" ? "Browser wallet" : evm.name;
    const id = name.trim().toLowerCase();
    const existing = options.get(id);
    if (!existing?.evm) options.set(id, { id, name, icon: evm.icon, ...existing, evm });
  }
  return [...options.values()];
}

function useBrowserWallet(connector: Connector | undefined) {
  const [available, setAvailable] = useState<Connector>();
  useEffect(() => {
    if (!connector) return;
    let active = true;
    const detect = async () => {
      const provider = await connector.getProvider().catch(() => undefined);
      if (active) setAvailable(provider ? connector : undefined);
    };
    void detect();
    window.addEventListener("ethereum#initialized", detect);
    return () => {
      active = false;
      window.removeEventListener("ethereum#initialized", detect);
    };
  }, [connector]);
  return available === connector ? available : undefined;
}

export function useWalletOptions() {
  const { network } = useNetwork();
  const wallets = useWallets();
  const connectors = useConnectors();
  const installed = connectors.filter(({ type, id }) => type === "injected" && id !== "injected");
  const browserWallet = useBrowserWallet(connectors.find(({ id }) => id === "injected"));
  const evmWallets = !installed.length && browserWallet ? [browserWallet] : installed;
  return mergeWallets(
    wallets.filter((wallet) => wallet.chains.includes(`sui:${network}`)),
    evmWallets,
  );
}
