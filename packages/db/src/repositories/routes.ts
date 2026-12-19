import type { ChainId } from "@flux/domain";
import type { DbClient } from "../client";
import type { Database } from "../database.types";
import { unwrap } from "../result";

export type RouteRow = Database["public"]["Tables"]["routes"]["Row"];
export type RouteInsert = Database["public"]["Tables"]["routes"]["Insert"];

const ROUTE_KEY = "provider_id,source_chain,source_asset,destination_chain,destination_asset";

export type RoutePair = {
  sourceChain: ChainId;
  sourceAsset: string;
  destinationChain: ChainId;
  destinationAsset: string;
};

export function createRoutesRepository(db: DbClient) {
  return {
    async listEnabled(): Promise<RouteRow[]> {
      return unwrap(await db.from("routes").select("*").eq("is_enabled", true));
    },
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
    async upsert(route: RouteInsert): Promise<RouteRow> {
      return unwrap(await db.from("routes").upsert(route, { onConflict: ROUTE_KEY }).select("*").single());
    },
    async setEnabled(id: string, isEnabled: boolean): Promise<RouteRow | null> {
      const rows = unwrap(
        await db.from("routes").update({ is_enabled: isEnabled }).eq("id", id).select("*"),
      );
      return rows[0] ?? null;
    },
  };
}

export type RoutesRepository = ReturnType<typeof createRoutesRepository>;
