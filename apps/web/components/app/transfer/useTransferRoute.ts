"use client";
import { useCallback, useEffect, useState } from "react";
import type { RouteView } from "@flux/domain";
import { api } from "@/lib/api";

export type Direction = "sui-to-rh" | "rh-to-sui";

export type RouteState =
  | { status: "loading" }
  | { status: "ready"; route: RouteView }
  | { status: "unavailable" };

const matchRoute = (routes: RouteView[], direction: Direction) =>
  routes.find((r) =>
    direction === "sui-to-rh"
      ? r.source.chain === "sui" && r.destination.chain === "robinhood"
      : r.source.chain === "robinhood" && r.destination.chain === "sui",
  );

/** Loads available routes and lets the user flip between Sui -> RH and RH -> Sui when both exist. */
export function useTransferRoute(onFlip?: () => void) {
  const [routes, setRoutes] = useState<RouteView[] | null>(null);
  const [direction, setDirection] = useState<Direction>("sui-to-rh");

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

  const canReverse = Boolean(routes && matchRoute(routes, "rh-to-sui") && matchRoute(routes, "sui-to-rh"));
  const toggleDirection = useCallback(() => {
    if (!canReverse) return;
    setDirection((prev) => (prev === "sui-to-rh" ? "rh-to-sui" : "sui-to-rh"));
    onFlip?.();
  }, [canReverse, onFlip]);

  const activeRoute = routes ? matchRoute(routes, direction) : undefined;
  const state: RouteState =
    routes === null ? { status: "loading" } : activeRoute ? { status: "ready", route: activeRoute } : { status: "unavailable" };

  return { state, direction, canReverse, toggleDirection };
}
