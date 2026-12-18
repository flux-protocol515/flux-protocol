"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Network } from "@flux/domain";
import { isNetworkAvailable, setActiveNetwork } from "@/lib/network";
import { publicEnv } from "@/lib/public-env";

const STORAGE_KEY = "flux:network";

type NetworkContextValue = {
  network: Network;
  setNetwork: (network: Network) => void;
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
  const [network, setNetworkState] = useState<Network>(readInitialNetwork);

  useEffect(() => {
    setActiveNetwork(network);
    document.documentElement.dataset.network = network;
  }, [network]);

  const setNetwork = useCallback((next: Network) => {
    if (!isNetworkAvailable(next)) return;
    setActiveNetwork(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    setNetworkState(next);
  }, []);

  return <NetworkContext.Provider value={{ network, setNetwork }}>{children}</NetworkContext.Provider>;
}

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error("useNetwork must be used inside NetworkProvider");
  return ctx;
}
