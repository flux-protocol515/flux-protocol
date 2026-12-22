import { describe, expect, it, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { FluxApiClient } from "./client";
import type { McpConfig } from "./config";
import { createFluxMcpServer } from "./server";

const testConfig: McpConfig = {
  apiUrl: "https://api.fluxprotocol.network",
  webUrl: "https://fluxprotocol.network",
  network: "mainnet",
  port: 4002,
  host: "127.0.0.1",
};

const sampleStock = {
  id: "b957af4e-bbeb-4772-b685-0d48687e1e30",
  symbol: "AAPL",
  name: "Apple",
  tokenAddress: "0xaf3d76f1834a1d425780943c99ea8a608f8a93f9",
  decimals: 18,
  poolFee: 500,
  maxOrder: "100000000",
  logoUrl: "https://api.fluxprotocol.network/api/v1/rwa/assets/b957af4e-bbeb-4772-b685-0d48687e1e30/logo",
  market: { priceUsd: "338.46", change24hBps: 197, updatedAt: "2026-12-22T00:00:00.000Z" },
};

async function connectTestPair(clientStub: Partial<FluxApiClient>) {
  const server = createFluxMcpServer(testConfig, clientStub as FluxApiClient);
  const client = new Client({ name: "test-client", version: "0.1.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return { client, server };
}

function parseToolText(res: unknown) {
  const items = (res as { content?: Array<{ text?: string }> }).content;
  const text = items?.[0]?.text;
  if (!text) throw new Error("Missing tool text content");
  return JSON.parse(text);
}

describe("@flux/mcp server", () => {
  it("lists all 9 tools and 2 resources", async () => {
    const { client } = await connectTestPair({});
    const [{ tools }, { resources }] = await Promise.all([client.listTools(), client.listResources()]);
    expect(tools.map((t) => t.name).sort()).toEqual([
      "flux_get_stock",
      "flux_get_supported_routes",
      "flux_get_transaction",
      "flux_list_stocks",
      "flux_list_transactions",
      "flux_prepare_transaction",
      "flux_quote_bridge",
      "flux_quote_stock_buy",
      "flux_quote_stock_sell",
    ]);
    expect(resources.map((r) => r.uri).sort()).toEqual([
      "flux://contracts/mainnet",
      "flux://docs/overview",
    ]);
  });

  it("resolves stock by ticker case-insensitively", async () => {
    const { client } = await connectTestPair({
      listStocks: vi.fn().mockResolvedValue([sampleStock]),
    });
    const res = await client.callTool({ name: "flux_get_stock", arguments: { ticker: "aapl" } });
    expect(res.isError).toBeFalsy();
    const parsed = parseToolText(res);
    expect(parsed.id).toBe(sampleStock.id);
    expect(parsed.symbol).toBe("AAPL");
  });

  it("prepares non-custodial transaction with activityUrl", async () => {
    const txId = "346dd76d-cea8-4385-b577-af0ab7c0b3ab";
    const quoteId = "bf95c22b-e9d5-4151-a9b1-bc05e00331d5";
    const { client } = await connectTestPair({
      prepareTransaction: vi.fn().mockResolvedValue({
        transaction: { id: txId, quoteId, status: "AWAITING_USER_SIGNATURE" },
        unsignedTransaction: { chain: "robinhood", payload: "{}", payloadHash: "abc" },
      }),
    });
    const res = await client.callTool({
      name: "flux_prepare_transaction",
      arguments: { quoteId },
    });
    expect(res.isError).toBeFalsy();
    const parsed = parseToolText(res);
    expect(parsed.transaction.id).toBe(txId);
    expect(parsed.activityUrl).toBe(`https://fluxprotocol.network/app/activity/${txId}`);
  });

  it("returns isError=true when stock ticker is not found", async () => {
    const { client } = await connectTestPair({
      listStocks: vi.fn().mockResolvedValue([sampleStock]),
    });
    const res = await client.callTool({
      name: "flux_quote_stock_buy",
      arguments: {
        ticker: "UNKNOWN",
        amount: "1000000",
        sender: "0x" + "1".repeat(64),
        recipient: "0x" + "2".repeat(40),
      },
    });
    expect(res.isError).toBe(true);
    const parsed = parseToolText(res);
    expect(parsed.error).toBe("STOCK_NOT_FOUND");
  });
});
