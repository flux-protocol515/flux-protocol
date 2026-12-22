import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { loadConfig } from "./config";
import { createFluxMcpServer } from "./server";

function setCorsHeaders(res: ServerResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, mcp-session-id, Last-Event-ID");
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function handleMcpRequest(req: IncomingMessage, res: ServerResponse, config: ReturnType<typeof loadConfig>) {
  const server = createFluxMcpServer(config);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(req, res);
}

function main() {
  const config = loadConfig();
  const httpServer = createServer(async (req, res) => {
    setCorsHeaders(res);
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const pathname = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`).pathname;
    if (pathname === "/health" && req.method === "GET") {
      sendJson(res, 200, { ok: true, service: "@flux/mcp", network: config.network });
      return;
    }

    if (pathname === "/mcp") {
      try {
        await handleMcpRequest(req, res, config);
      } catch (error) {
        console.error("MCP request error:", error);
        if (!res.headersSent) {
          sendJson(res, 500, {
            jsonrpc: "2.0",
            error: { code: -32603, message: "Internal server error" },
            id: null,
          });
        }
      }
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  });

  httpServer.listen(config.port, config.host, () => {
    console.log(`FLUX MCP HTTP server listening on http://${config.host}:${config.port}/mcp`);
  });
}

main();
