import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../../context";
import { idParamsSchema, parseInput, quoteRequestSchema } from "../../validation";

export async function quotesRoutes(app: FastifyInstance, deps: AppDeps) {
  app.post("/quotes", async (request, reply) => {
    const body = parseInput(quoteRequestSchema, request.body);
    const data = await deps.quoteService.requestQuotes(body);
    return reply.status(201).send({ data });
  });

  app.get("/quotes/:id", async (request) => {
    const { id } = parseInput(idParamsSchema, request.params);
    return { data: await deps.quoteService.getQuote(id) };
  });
}
