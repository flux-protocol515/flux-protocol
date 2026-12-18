"use client";
import { useEffect, useState } from "react";
import type { RouteView } from "@flux/domain";
import { api } from "@/lib/api";

export type RouteState =
  { status: "loading" } | { status: "ready"; route: RouteView } | { status: "unavailable" };

const isSuiToRobinhood = (route: RouteView) =>
  route.source.chain === "sui" && route.destination.chain === "robinhood";

/** Loads the open Sui to Robinhood Chain route from the API. */
export function useTransferRoute(): RouteState {
  const [state, setState] = useState<RouteState>({ status: "loading" });
  useEffect(() => {
    let active = true;
    api
      .listRoutes()
      .then((routes) => routes.find(isSuiToRobinhood))
      .catch(() => undefined)
      .then((route) => {
        if (active) setState(route ? { status: "ready", route } : { status: "unavailable" });
      });
    return () => {
      active = false;
    };
  }, []);
  return state;
}
