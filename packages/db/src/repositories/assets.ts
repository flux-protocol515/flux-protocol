import type { DbClient } from "../client";
import type { Database } from "../database.types";
import { unwrap } from "../result";

export type AssetRow = Database["public"]["Tables"]["assets"]["Row"];
export type AssetInsert = Database["public"]["Tables"]["assets"]["Insert"];

export function createAssetsRepository(db: DbClient) {
  return {
    async listEnabled(): Promise<AssetRow[]> {
      return unwrap(
        await db.from("assets").select("*").eq("is_enabled", true).order("chain").order("symbol"),
      );
    },
    async upsert(asset: AssetInsert): Promise<AssetRow> {
      return unwrap(
        await db.from("assets").upsert(asset, { onConflict: "chain,token_address" }).select("*").single(),
      );
    },
    async setEnabled(id: string, isEnabled: boolean): Promise<AssetRow | null> {
      const rows = unwrap(
        await db.from("assets").update({ is_enabled: isEnabled }).eq("id", id).select("*"),
      );
      return rows[0] ?? null;
    },
  };
}

export type AssetsRepository = ReturnType<typeof createAssetsRepository>;
