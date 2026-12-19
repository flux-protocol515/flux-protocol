import { timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { ERROR_CODES, isPositiveBaseUnitAmount } from "@flux/domain";
import { z } from "zod";
import type { AppDeps } from "../../context";
import { AppError } from "../../errors";
import { parseInput } from "../../validation";

const toggleSchema = z.object({
  isEnabled: z.boolean(),
  actor: z.string().trim().min(1).max(64).default("admin"),
});

/** Only these columns belong to admins; the sync job owns the rest of the registry. */
const stockChangeSchema = z
  .object({
    isEnabled: z.boolean(),
    /** USDG base units. Null removes the admin limit. */
    maxOrderUsdg: z.string().refine(isPositiveBaseUnitAmount).nullable(),
    featuredRank: z.number().int().min(1).max(1_000).nullable(),
    /** Chart symbol such as EXCHANGE:TICKER. Null goes back to the one from the directory. */
    listing: z
      .string()
      .regex(/^[A-Z]+:[A-Z0-9.]+$/)
      .nullable(),
  })
  .partial()
  .refine((change) => Object.keys(change).length > 0, "Nothing to change");

const actorSchema = toggleSchema.pick({ actor: true });

const idParamSchema = z.object({ id: z.string().trim().min(1) });
const uuidParamSchema = z.object({ id: z.string().uuid() });

function assertAdminAuth(request: FastifyRequest, configuredKey: string | undefined) {
  if (!configuredKey) throw new AppError(ERROR_CODES.PROVIDER_UNAVAILABLE, "Admin API is disabled", 503);
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new AppError(ERROR_CODES.VALIDATION_FAILED, "Unauthorized", 401);
  const token = Buffer.from(header.slice(7));
  const expected = Buffer.from(configuredKey);
  if (token.length !== expected.length || !timingSafeEqual(token, expected)) {
    throw new AppError(ERROR_CODES.VALIDATION_FAILED, "Unauthorized", 401);
  }
}

type ToggleArgs = {
  deps: AppDeps;
  action: string;
  target: string;
  update: () => Promise<unknown | null>;
  body: z.infer<typeof toggleSchema>;
};

async function handleToggle({ deps, action, target, update, body }: ToggleArgs) {
  const row = await update();
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, "Target not found", 404);
  await deps.adminAuditLogs.record({
    actor: body.actor,
    action,
    target,
    payload: { isEnabled: body.isEnabled },
  });
  return { data: row };
}

async function changeStock(deps: AppDeps, id: string, body: unknown) {
  const change = parseInput(stockChangeSchema, body);
  const row = await deps.stocks.updateByAdmin(id, {
    is_enabled: change.isEnabled,
    admin_max_order_usdg: change.maxOrderUsdg,
    admin_listing: change.listing,
    featured_rank: change.featuredRank,
  });
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, "Target not found", 404);
  const { actor } = parseInput(actorSchema, body);
  await deps.adminAuditLogs.record({ actor, action: "stock.update", target: id, payload: change });
  return { data: row };
}

function stockRoutes(app: FastifyInstance, deps: AppDeps) {
  // Lists every synced stock, including the ones that are not enabled yet.
  app.get("/admin/stocks", async () => ({ data: await deps.stocks.listAll() }));

  app.patch("/admin/stocks/:id", async (request) => {
    const { id } = parseInput(uuidParamSchema, request.params);
    return changeStock(deps, id, request.body);
  });
}

export async function adminRoutes(app: FastifyInstance, deps: AppDeps) {
  app.addHook("preHandler", async (request) => {
    assertAdminAuth(request, deps.env.ADMIN_API_KEY);
  });

  stockRoutes(app, deps);

  app.patch("/admin/providers/:id", async (request) => {
    const { id } = idParamSchema.parse(request.params);
    const body = toggleSchema.parse(request.body);
    return handleToggle({
      deps,
      action: "provider.toggle",
      target: id,
      update: () => deps.providers.setEnabled(id, body.isEnabled),
      body,
    });
  });

  app.patch("/admin/routes/:id", async (request) => {
    const { id } = uuidParamSchema.parse(request.params);
    const body = toggleSchema.parse(request.body);
    return handleToggle({
      deps,
      action: "route.toggle",
      target: id,
      update: () => deps.routes.setEnabled(id, body.isEnabled),
      body,
    });
  });

  app.patch("/admin/assets/:id", async (request) => {
    const { id } = uuidParamSchema.parse(request.params);
    const body = toggleSchema.parse(request.body);
    return handleToggle({
      deps,
      action: "asset.toggle",
      target: id,
      update: () => deps.assets.setEnabled(id, body.isEnabled),
      body,
    });
  });
}
