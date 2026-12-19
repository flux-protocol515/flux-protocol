"use client";
import { useEffect, useState } from "react";
import { isTerminalStatus } from "@flux/domain";
import { api, type TransactionDetail } from "@/lib/api";

export type DetailState =
  { status: "loading" } | { status: "ready"; detail: TransactionDetail } | { status: "failed" };

const REFRESH_MS = 10_000;

/** Loads one transfer and keeps refreshing it until its status is final. */
export function useTransactionDetail(id: string, retryOnError = false): DetailState {
  const [state, setState] = useState<DetailState>({ status: "loading" });
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const detail = await api.getTransaction(id);
        if (!active) return;
        setState({ status: "ready", detail });
        if (!isTerminalStatus(detail.transaction.status)) timer = setTimeout(load, REFRESH_MS);
      } catch {
        if (!active) return;
        setState({ status: "failed" });
        if (retryOnError) timer = setTimeout(load, REFRESH_MS);
      }
    };
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, retryOnError]);
  return state;
}
