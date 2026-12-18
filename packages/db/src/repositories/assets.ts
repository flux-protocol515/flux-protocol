import type { DbClient } from "../client";
import type { Database } from "../database.types";
import { unwrap } from "../result";

export type AssetRow = Database["public"]["Tables"]["assets"]["Row"];

export function createAssetsRepository(db: DbClient) {
  return {
    async listEnabled(): Promise<AssetRow[]> {
      return unwrap(
        await db.from("assets").select("*").eq("is_enabled", true).order("chain").order("symbol"),
      );
    },
  };
}

export type AssetsRepository = ReturnType<typeof createAssetsRepository>;
