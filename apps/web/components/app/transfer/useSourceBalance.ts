"use client";
import { useEffect, useMemo, useState } from "react";
import { SuiGrpcClient } from "@mysten/sui/grpc";
import { DEPLOYMENTS, fromBaseUnits, type ChainId, type Network } from "@flux/domain";
import { erc20Abi, type Address } from "viem";
import { useReadContract } from "wagmi";
import { SUI_FULLNODE_URLS } from "@/lib/sui";

export type SourceBalanceState = {
  balance: bigint | null;
  formatted: string | null;
  loading: boolean;
};

/** Reads the connected wallet's token balance on the active source chain. */
export function useSourceBalance(params: {
  network: Network;
  sourceChain: ChainId;
  sender: string | undefined;
  tokenAddress: string;
  decimals: number;
  refreshKey?: string | number;
}): SourceBalanceState {
  const { network, sourceChain, sender, tokenAddress, decimals, refreshKey } = params;
  const isSui = sourceChain === "sui";
  const isEvm = sourceChain === "robinhood";

  const suiClient = useMemo(
    () => new SuiGrpcClient({ network, baseUrl: SUI_FULLNODE_URLS[network] }),
    [network],
  );

  const [suiState, setSuiState] = useState<{
    key: string;
    balance: bigint | null;
    loading: boolean;
  }>({ key: "", balance: null, loading: false });

  const suiKey = isSui && sender ? `${network}:${sender}:${tokenAddress}:${refreshKey ?? ""}` : "";

  useEffect(() => {
    if (!isSui || !sender || !suiKey) return;
    let cancelled = false;
    setSuiState({ key: suiKey, balance: null, loading: true });

    suiClient
      .getBalance({ owner: sender, coinType: tokenAddress })
      .then((res) => {
        if (cancelled) return;
        const raw = res.balance?.balance ?? "0";
        setSuiState({ key: suiKey, balance: BigInt(raw), loading: false });
      })
      .catch(() => {
        if (cancelled) return;
        setSuiState({ key: suiKey, balance: null, loading: false });
      });

    return () => {
      cancelled = true;
    };
  }, [isSui, sender, tokenAddress, suiClient, suiKey]);

  const evmResult = useReadContract({
    address: tokenAddress as Address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: sender ? [sender as Address] : undefined,
    chainId: DEPLOYMENTS[network].robinhood.chainId,
    query: {
      enabled: isEvm && Boolean(sender),
    },
  });

  useEffect(() => {
    if (isEvm && sender && refreshKey) {
      void evmResult.refetch();
    }
  }, [isEvm, sender, refreshKey, evmResult.refetch]);

  if (!sender) return { balance: null, formatted: null, loading: false };

  if (isSui) {
    const active = suiState.key === suiKey ? suiState : { balance: null, loading: true };
    return {
      balance: active.balance,
      formatted: active.balance !== null ? fromBaseUnits(active.balance.toString(), decimals) : null,
      loading: active.loading,
    };
  }

  const evmBalance = typeof evmResult.data === "bigint" ? evmResult.data : null;
  return {
    balance: evmBalance,
    formatted: evmBalance !== null ? fromBaseUnits(evmBalance.toString(), decimals) : null,
    loading: evmResult.isLoading,
  };
}
