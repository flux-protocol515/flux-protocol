import { timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { ERROR_CODES } from "@flux/domain";
import { z } from "zod";
import type { AppDeps } from "../../context";
import { AppError } from "../../errors";

const toggleSchema = z.object({
  isEnabled: z.boolean(),
  actor: z.string().trim().min(1).max(64).default("admin"),
});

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

export async function adminRoutes(app: FastifyInstance, deps: AppDeps) {
  app.addHook("preHandler", async (request) => {
    assertAdminAuth(request, deps.env.ADMIN_API_KEY);
  });

  app.patch("/admin/providers/:id", async (request) => {
    const { id } = idParamSchema.parse(request.params);
    const body = toggleSchema.parse(request.body);
    return handleToggle({ deps, action: "provider.toggle", target: id, update: () => deps.providers.setEnabled(id, body.isEnabled), body });
  });

  app.patch("/admin/routes/:id", async (request) => {
    const { id } = uuidParamSchema.parse(request.params);
    const body = toggleSchema.parse(request.body);
    return handleToggle({ deps, action: "route.toggle", target: id, update: () => deps.routes.setEnabled(id, body.isEnabled), body });
  });

  app.patch("/admin/assets/:id", async (request) => {
    const { id } = uuidParamSchema.parse(request.params);
    const body = toggleSchema.parse(request.body);
    return handleToggle({ deps, action: "asset.toggle", target: id, update: () => deps.assets.setEnabled(id, body.isEnabled), body });
  });
}
