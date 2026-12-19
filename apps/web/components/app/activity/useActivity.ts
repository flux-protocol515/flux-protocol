"use client";
import { useEffect, useState } from "react";
import type { TransactionView } from "@flux/domain";
import { api } from "@/lib/api";

export type ActivityState =
  | { status: "disconnected" }
  | { status: "loading" }
  | { status: "ready"; transactions: TransactionView[] }
  | { status: "failed" };

const REFRESH_MS = 15_000;

function mergeTransactions(groups: TransactionView[][]): TransactionView[] {
  const byId = new Map<string, TransactionView>();
  for (const list of groups) {
    for (const tx of list) byId.set(tx.id, tx);
  }
  return [...byId.values()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** Transfers sent from any connected wallet (`senders`), refreshed while the page is open. */
export function useActivity(senders: readonly string[]): ActivityState {
  const key = senders.join(",");
  const [state, setState] = useState<ActivityState>({ status: "loading" });

  useEffect(() => {
    if (senders.length === 0) return;
    let active = true;
    const load = () =>
      Promise.all(senders.map((sender) => api.listTransactions(sender)))
        .then((groups) => active && setState({ status: "ready", transactions: mergeTransactions(groups) }))
        .catch(() => active && setState({ status: "failed" }));
    void load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
    // `key` tracks the exact list of connected sender addresses.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return senders.length > 0 ? state : { status: "disconnected" };
}
