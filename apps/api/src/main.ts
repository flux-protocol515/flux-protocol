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

  await app.listen({ port: env.API_PORT, host: env.API_HOST });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
