"use client";
import { useQuery } from "@tanstack/react-query";
import type { StockView } from "@flux/domain";
import { api } from "@/lib/api";
import { useNetwork } from "../NetworkProvider";

const STALE_MS = 60_000;

/** Stocks that can be bought, as the API lists them. Nothing about them is stored in the app. */
export function useStocks(enabled = true) {
  const { network } = useNetwork();
  return useQuery<StockView[]>({
    queryKey: ["stocks", network],
    queryFn: api.listStocks,
    staleTime: STALE_MS,
    refetchInterval: STALE_MS,
    enabled,
  });
}

/** The listed stock with this token address. Undefined while loading, or when it is not listed. */
export function useStock(tokenAddress: string | null): StockView | undefined {
  const { data } = useStocks(tokenAddress !== null);
  return data?.find((stock) => stock.tokenAddress === tokenAddress?.toLowerCase());
}
