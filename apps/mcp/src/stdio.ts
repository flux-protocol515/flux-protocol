import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config";
import { createFluxMcpServer } from "./server";

async function main() {
  const config = loadConfig();
  const server = createFluxMcpServer(config);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Failed to start FLUX MCP stdio server:", error);
  process.exit(1);
});
