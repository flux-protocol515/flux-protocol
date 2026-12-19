import type { DbClient } from "../client";
import type { Database } from "../database.types";
import { unwrap, unwrapMaybe } from "../result";

export type QuoteRow = Database["public"]["Tables"]["quotes"]["Row"];
export type QuoteInsert = Database["public"]["Tables"]["quotes"]["Insert"];

export function createQuotesRepository(db: DbClient) {
  return {
    async create(quote: QuoteInsert): Promise<QuoteRow> {
      return unwrap(await db.from("quotes").insert(quote).select("*").single());
    },
    async findById(id: string): Promise<QuoteRow | null> {
      return unwrapMaybe(await db.from("quotes").select("*").eq("id", id).maybeSingle());
    },
    async findSourceAssets(ids: readonly string[]): Promise<Map<string, string>> {
      if (ids.length === 0) return new Map();
      const rows = unwrap(await db.from("quotes").select("id, source_asset").in("id", [...new Set(ids)]));
      return new Map(rows.map((row) => [row.id, row.source_asset]));
    },
  };
}

export type QuotesRepository = ReturnType<typeof createQuotesRepository>;
