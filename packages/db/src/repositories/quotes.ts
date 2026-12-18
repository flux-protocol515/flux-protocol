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
  };
}

export type QuotesRepository = ReturnType<typeof createQuotesRepository>;
