import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../../context";
import {
  createTransactionSchema,
  idempotencyHeadersSchema,
  idParamsSchema,
  listTransactionsQuerySchema,
  parseInput,
  submitSourceSchema,
} from "../../validation";

export async function transactionsRoutes(app: FastifyInstance, deps: AppDeps) {
  app.post("/transactions", async (request, reply) => {
    const headers = parseInput(idempotencyHeadersSchema, request.headers);
    const { quoteId } = parseInput(createTransactionSchema, request.body);
    const data = await deps.transactionService.create({
      quoteId,
      idempotencyKey: headers["idempotency-key"],
    });
    return reply.status(201).send({ data });
  });

  // The web app reports the digest after the user signed and sent the source transaction.
  app.post("/transactions/:id/source", async (request) => {
    const { id } = parseInput(idParamsSchema, request.params);
    const { sourceTxHash } = parseInput(submitSourceSchema, request.body);
    return { data: await deps.transactionService.submitSource(id, sourceTxHash) };
  });

  app.get("/transactions/:id", async (request) => {
    const { id } = parseInput(idParamsSchema, request.params);
    return { data: await deps.transactionService.get(id) };
  });

  app.get("/transactions", async (request) => {
    const { sender, limit } = parseInput(listTransactionsQuerySchema, request.query);
    return { data: await deps.transactionService.listBySender(sender, limit) };
  });
}
