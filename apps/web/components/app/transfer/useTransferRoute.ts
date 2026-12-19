"use client";
import { useCallback, useEffect, useState } from "react";
import type { RouteView } from "@flux/domain";
import { api } from "@/lib/api";
import { useNetwork } from "../NetworkProvider";

export type Direction = "sui-to-rh" | "rh-to-sui";

export type RouteState =
  { status: "loading" } | { status: "ready"; route: RouteView } | { status: "unavailable" };

const matchRoute = (routes: RouteView[], direction: Direction) =>
  routes.find((r) =>
    direction === "sui-to-rh"
      ? r.source.chain === "sui" && r.destination.chain === "robinhood"
      : r.source.chain === "robinhood" && r.destination.chain === "sui",
  );

/** Loads available routes and follows the source chain selected in the app. */
export function useTransferRoute() {
  const [routes, setRoutes] = useState<RouteView[] | null>(null);
  const { sourceChain, setSourceChain } = useNetwork();
  const direction: Direction = sourceChain === "sui" ? "sui-to-rh" : "rh-to-sui";

  useEffect(() => {
    let active = true;
    api
      .listRoutes()
      .then((list) => active && setRoutes(list))
      .catch(() => active && setRoutes([]));
    return () => {
      active = false;
    };
  }, []);

  const reverseDirection = direction === "sui-to-rh" ? "rh-to-sui" : "sui-to-rh";
  const canReverse = Boolean(routes && matchRoute(routes, reverseDirection));
  const toggleDirection = useCallback(() => {
    if (!canReverse) return;
    setSourceChain(sourceChain === "sui" ? "robinhood" : "sui");
  }, [canReverse, setSourceChain, sourceChain]);

  const activeRoute = routes ? matchRoute(routes, direction) : undefined;
  const state: RouteState =
    routes === null
      ? { status: "loading" }
      : activeRoute
        ? { status: "ready", route: activeRoute }
        : { status: "unavailable" };

  return { state, activeRoute, direction, canReverse, toggleDirection };
}
