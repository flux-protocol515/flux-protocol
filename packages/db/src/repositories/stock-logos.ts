import type { DbClient } from "../client";
import { DbError } from "../result";

const BUCKET = "stock-logos";

/** Logo files in a private Supabase Storage bucket. Browsers only get them through the API. */
export function createStockLogosRepository(db: DbClient) {
  const bucket = () => db.storage.from(BUCKET);
  return {
    async upload(path: string, file: Uint8Array, contentType: string): Promise<void> {
      const { error } = await bucket().upload(path, file, { contentType, upsert: true });
      if (error) throw new DbError(error.message);
    },
    async download(path: string): Promise<Uint8Array> {
      const { data, error } = await bucket().download(path);
      if (error) throw new DbError(error.message);
      return new Uint8Array(await data.arrayBuffer());
    },
  };
}

export type StockLogosRepository = ReturnType<typeof createStockLogosRepository>;
