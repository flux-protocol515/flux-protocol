import type { FastifyInstance } from "fastify";
import { CHAINS } from "@flux/domain";

export async function chainsRoutes(app: FastifyInstance) {
  app.get("/chains", async () => ({ data: CHAINS }));
}
