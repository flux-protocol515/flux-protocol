import type { FastifyInstance } from "fastify";
import type { AppDeps } from "../../context";
import { adminRoutes } from "./admin";
import { assetsRoutes } from "./assets";
import { chainsRoutes } from "./chains";
import { providersRoutes } from "./providers";
import { quotesRoutes } from "./quotes";
import { routesRoutes } from "./routes";
import { stocksRoutes } from "./stocks";
import { transactionsRoutes } from "./transactions";

export async function v1Routes(app: FastifyInstance, deps: AppDeps) {
  await chainsRoutes(app);
  await assetsRoutes(app, deps);
  await providersRoutes(app, deps);
  await routesRoutes(app, deps);
  await quotesRoutes(app, deps);
  await transactionsRoutes(app, deps);
  await stocksRoutes(app, deps);
  await app.register((instance) => adminRoutes(instance, deps));
}
