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

/** Transfers sent from `sender`, refreshed while the page is open. */
export function useActivity(sender: string | undefined): ActivityState {
  const [state, setState] = useState<ActivityState>({ status: "loading" });
  useEffect(() => {
    if (!sender) return;
    let active = true;
    const load = () =>
      api
        .listTransactions(sender)
        .then((transactions) => active && setState({ status: "ready", transactions }))
        .catch(() => active && setState({ status: "failed" }));
    void load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [sender]);
  return sender ? state : { status: "disconnected" };
}
