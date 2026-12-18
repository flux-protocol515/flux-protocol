import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { SupabaseEnv } from "@flux/config/server";
import type { Database } from "./database.types";

export type DbClient = SupabaseClient<Database>;

// Uses the service role, so it may ONLY be created in backend services
// (apps/api, apps/indexer). apps/web is not allowed to import this package.
export function createDbClient(env: SupabaseEnv): DbClient {
  return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
