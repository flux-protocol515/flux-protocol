import type { DbClient } from "../client";
import type { Database } from "../database.types";
import { unwrap, unwrapMaybe } from "../result";

export type StockRow = Database["public"]["Tables"]["stocks"]["Row"];

/** Columns the sync job owns. Admin columns are missing on purpose, so a sync can never change them. */
export type SyncedStock = Pick<
  StockRow,
  | "token_address"
  | "symbol"
  | "name"
  | "decimals"
  | "ui_multiplier"
  | "is_token_paused"
  | "pool_fee"
  | "pool_address"
  | "max_order_usdg"
  | "price_feed"
  | "logo_source_url"
  | "synced_at"
> &
  /** Left out to keep the stored one. */
  Partial<Pick<StockRow, "listing">>;

export type StockAdminChange = Partial<
  Pick<StockRow, "is_enabled" | "admin_listing" | "admin_max_order_usdg" | "featured_rank">
>;

export type StockPriceUpdate = {
  price: number;
  isHalted: boolean;
  /** Milliseconds since 1970, like the time of the history. */
  at: number;
  history: { prices: number[]; at: number };
};

export type StockTrendUpdate = { changePercent: number | null; trend: number[] };

export type StockLogo = { logo_path: string; logo_content_type: string };

function createStockQueries(db: DbClient) {
  return {
    async listAll(): Promise<StockRow[]> {
      return unwrap(await db.from("stocks").select("*").order("symbol"));
    },
    /** Featured stocks first, in their order. */
    async listEnabled(): Promise<StockRow[]> {
      return unwrap(
        await db
          .from("stocks")
          .select("*")
          .eq("is_enabled", true)
          .order("featured_rank", { ascending: true, nullsFirst: false })
          .order("symbol"),
      );
    },
    async findById(id: string): Promise<StockRow | null> {
      return unwrapMaybe(await db.from("stocks").select("*").eq("id", id).maybeSingle());
    },
  };
}

export function createStocksRepository(db: DbClient) {
  return {
    ...createStockQueries(db),
    /** New stocks start disabled, which is the column default. */
    async upsertSynced(stock: SyncedStock): Promise<StockRow> {
      return unwrap(
        await db.from("stocks").upsert(stock, { onConflict: "token_address" }).select("*").single(),
      );
    },
    async setLogo(id: string, logo: StockLogo): Promise<void> {
      unwrapMaybe(await db.from("stocks").update(logo).eq("id", id));
    },
    async setPrice(id: string, { price, isHalted, at, history }: StockPriceUpdate): Promise<void> {
      const change = {
        market_price: price,
        market_is_halted: isHalted,
        market_at: new Date(at).toISOString(),
        market_history: history.prices,
        market_history_at: new Date(history.at).toISOString(),
      };
      unwrapMaybe(await db.from("stocks").update(change).eq("id", id));
    },
    async setTrend(id: string, { changePercent, trend }: StockTrendUpdate): Promise<void> {
      const change = { market_change_percent: changePercent, market_trend: trend };
      unwrapMaybe(await db.from("stocks").update(change).eq("id", id));
    },
    async updateByAdmin(id: string, change: StockAdminChange): Promise<StockRow | null> {
      const rows = unwrap(await db.from("stocks").update(change).eq("id", id).select("*"));
      return rows[0] ?? null;
    },
  };
}

export type StocksRepository = ReturnType<typeof createStocksRepository>;
