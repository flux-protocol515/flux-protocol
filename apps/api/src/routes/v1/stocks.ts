import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../../context";
import { assertStockAccess } from "../../plugins/stock-access";
import { idParamsSchema, parseInput, stockQuoteRequestSchema, stockSellQuoteRequestSchema } from "../../validation";

const LOGO_LIMIT = { max: 1_200, timeWindow: "1 minute" };
const LOGO_CACHE = "public, max-age=86400, stale-while-revalidate=604800";

export async function stocksRoutes(app: FastifyInstance, { env, stockService }: AppDeps) {
  app.get("/rwa/assets", async () => ({ data: await stockService.list() }));

  app.get("/rwa/assets/:id", async (request) => {
    const { id } = parseInput(idParamsSchema, request.params);
    return { data: await stockService.get(id) };
  });

  // The web app runs on another origin, so the image must allow being embedded there. One page shows
  // dozens of logos, which browsers cache for a day, so they do not count towards the normal limit.
  app.get("/rwa/assets/:id/logo", { config: { rateLimit: LOGO_LIMIT } }, async (request, reply) => {
    const { id } = parseInput(idParamsSchema, request.params);
    const { file, contentType } = await stockService.getLogo(id);
    return reply
      .header("cache-control", LOGO_CACHE)
      .header("cross-origin-resource-policy", "cross-origin")
      .type(contentType)
      .send(Buffer.from(file));
  });

  app.post("/rwa/quotes", async (request, reply) => {
    assertStockAccess(request, env);
    const body = parseInput(stockQuoteRequestSchema, request.body);
    return reply.status(201).send({ data: await stockService.requestQuote(body) });
  });

  app.post("/rwa/sell-quotes", async (request, reply) => {
    assertStockAccess(request, env);
    const body = parseInput(stockSellQuoteRequestSchema, request.body);
    return reply.status(201).send({ data: await stockService.requestSellQuote(body) });
  });
}
