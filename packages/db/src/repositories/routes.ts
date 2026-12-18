import type { ChainId } from "@flux/domain";
import type { DbClient } from "../client";
import type { Database } from "../database.types";
import { unwrap } from "../result";

export type RouteRow = Database["public"]["Tables"]["routes"]["Row"];

export type RoutePair = {
  sourceChain: ChainId;
  sourceAsset: string;
  destinationChain: ChainId;
  destinationAsset: string;
};

export function createRoutesRepository(db: DbClient) {
  return {
    /** Enabled routes for one asset pair, one row per provider that may serve it. */
    async listEnabledForPair(pair: RoutePair): Promise<RouteRow[]> {
      return unwrap(
        await db
          .from("routes")
          .select("*")
          .eq("is_enabled", true)
          .eq("source_chain", pair.sourceChain)
          .eq("source_asset", pair.sourceAsset)
          .eq("destination_chain", pair.destinationChain)
          .eq("destination_asset", pair.destinationAsset),
      );
    },
  };
}

export type RoutesRepository = ReturnType<typeof createRoutesRepository>;
