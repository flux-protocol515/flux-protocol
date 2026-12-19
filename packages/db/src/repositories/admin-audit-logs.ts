import type { DbClient } from "../client";
import type { Database, Json } from "../database.types";
import { unwrap } from "../result";

export type AdminAuditLogRow = Database["public"]["Tables"]["admin_audit_logs"]["Row"];
export type AdminAuditLogInput = {
  actor: string;
  action: string;
  target?: string;
  payload?: Json;
};

export function createAdminAuditLogsRepository(db: DbClient) {
  return {
    async record(entry: AdminAuditLogInput): Promise<AdminAuditLogRow> {
      return unwrap(await db.from("admin_audit_logs").insert(entry).select("*").single());
    },
  };
}

export type AdminAuditLogsRepository = ReturnType<typeof createAdminAuditLogsRepository>;
