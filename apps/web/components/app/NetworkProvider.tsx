"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { ChainId, Network } from "@flux/domain";
import { isNetworkAvailable, setActiveNetwork } from "@/lib/network";
import { publicEnv } from "@/lib/public-env";

const STORAGE_KEY = "flux:network";

type NetworkContextValue = {
  network: Network;
  setNetwork: (network: Network) => void;
  sourceChain: ChainId;
  setSourceChain: (chain: ChainId) => void;
  selectInitialSource: (chain: ChainId) => void;
};

const NetworkContext = createContext<NetworkContextValue | null>(null);

function readInitialNetwork(): Network {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if ((saved === "testnet" || saved === "mainnet") && isNetworkAvailable(saved)) {
      setActiveNetwork(saved);
      return saved;
    }
  }
  const fallback = publicEnv.NEXT_PUBLIC_FLUX_NETWORK;
  setActiveNetwork(fallback);
  return fallback;
}

/** Provides active network state (Testnet / Mainnet) and syncs API + explorer config. */
export function NetworkProvider({ children }: { children: ReactNode }) {
  const [{ network, sourceChain }, setSelection] = useState<{
    network: Network;
    sourceChain: ChainId | null;
  }>(() => ({
    network: readInitialNetwork(),
    sourceChain: null,
  }));

  useEffect(() => {
    setActiveNetwork(network);
    document.documentElement.dataset.network = network;
  }, [network]);

  const setNetwork = useCallback((next: Network) => {
    if (!isNetworkAvailable(next)) return;
    setActiveNetwork(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    setSelection((current) => (current.network === next ? current : { network: next, sourceChain: null }));
  }, []);

  const setSourceChain = useCallback((chain: ChainId) => {
    setSelection((current) => ({ ...current, sourceChain: chain }));
  }, []);

  const selectInitialSource = useCallback(
    (chain: ChainId) => {
      setSelection((current) =>
        current.network !== network || current.sourceChain ? current : { ...current, sourceChain: chain },
      );
    },
    [network],
  );

  return (
    <NetworkContext.Provider
      value={{ network, setNetwork, sourceChain: sourceChain ?? "sui", setSourceChain, selectInitialSource }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error("useNetwork must be used inside NetworkProvider");
  return ctx;
}
