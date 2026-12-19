import type { DbClient } from "../client";
import type { Database } from "../database.types";
import { unwrap } from "../result";

export type ProviderRow = Database["public"]["Tables"]["providers"]["Row"];
export type ProviderInsert = Database["public"]["Tables"]["providers"]["Insert"];

export function createProvidersRepository(db: DbClient) {
  return {
    async listEnabled(): Promise<ProviderRow[]> {
      return unwrap(await db.from("providers").select("*").eq("is_enabled", true).order("id"));
    },
    async upsert(provider: ProviderInsert): Promise<ProviderRow> {
      return unwrap(await db.from("providers").upsert(provider, { onConflict: "id" }).select("*").single());
    },
    async setEnabled(id: string, isEnabled: boolean): Promise<ProviderRow | null> {
      const rows = unwrap(
        await db.from("providers").update({ is_enabled: isEnabled }).eq("id", id).select("*"),
      );
      return rows[0] ?? null;
    },
  };
}

export type ProvidersRepository = ReturnType<typeof createProvidersRepository>;
