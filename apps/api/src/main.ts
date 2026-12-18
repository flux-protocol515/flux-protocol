import { loadApiEnv } from "@flux/config/server";
import { createDbClient } from "@flux/db";
import { buildApp } from "./app";
import { createDeps } from "./deps";

async function main() {
  const env = loadApiEnv();
  const app = await buildApp(createDeps(env, createDbClient(env)), { logger: { level: env.LOG_LEVEL } });

  const shutdown = async () => {
    await app.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  // Railway injects PORT dynamically; fall back to API_PORT locally.
  const port = Number(process.env.PORT) || env.API_PORT;
  await app.listen({ port, host: env.API_HOST });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
