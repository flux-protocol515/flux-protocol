import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { CHAIN_IDS, DEPLOYMENTS, type StockView } from "@flux/domain";
import { z } from "zod";
import { FluxApiClient, FluxApiError } from "./client";
import type { McpConfig } from "./config";

function jsonContent(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

function errorContent(error: unknown) {
  const payload =
    error instanceof FluxApiError
      ? { error: error.code, status: error.status, message: error.message }
      : { error: "INTERNAL_ERROR", message: error instanceof Error ? error.message : String(error) };
  return {
    isError: true,
    content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
  };
}

async function runTool(fn: () => Promise<unknown>) {
  try {
    return jsonContent(await fn());
  } catch (error) {
    return errorContent(error);
  }
}

async function resolveStockAssetId(
  client: FluxApiClient,
  input: { assetId?: string; ticker?: string },
): Promise<StockView> {
  const stocks = await client.listStocks();
  const match = input.assetId
    ? stocks.find((stock) => stock.id === input.assetId)
    : stocks.find((stock) => stock.symbol.toUpperCase() === input.ticker?.trim().toUpperCase());
  if (!match) {
    throw new FluxApiError(404, "STOCK_NOT_FOUND", `Stock not found for ${input.assetId ?? input.ticker ?? "empty query"}`);
  }
  return match;
}

export function createFluxMcpServer(config: McpConfig, client: FluxApiClient = new FluxApiClient(config)) {
  const server = new McpServer({
    name: "flux-protocol",
    version: "0.1.0",
  });

  server.registerTool(
    "flux_get_supported_routes",
    {
      description: "List supported chains, bridge assets (USDC/USDG), and active transfer routes on FLUX Protocol.",
    },
    () =>
      runTool(async () => {
        const [assets, routes] = await Promise.all([client.listAssets(), client.listRoutes()]);
        return { network: config.network, chains: CHAIN_IDS, assets, routes };
      }),
  );

  server.registerTool(
    "flux_list_stocks",
    {
      description: "List all Robinhood Chain RWA stock tokens available on FLUX with latest USD price, 24h change, and trading status.",
    },
    () =>
      runTool(async () => {
        const stocks = await client.listStocks();
        return { count: stocks.length, stocks };
      }),
  );

  server.registerTool(
    "flux_get_stock",
    {
      description: "Get details for a single RWA stock token by ticker symbol (e.g. AAPL) or assetId UUID.",
      inputSchema: {
        ticker: z.string().trim().min(1).optional().describe("Stock ticker symbol, e.g. AAPL, NVDA, TSLA"),
        assetId: z.string().uuid().optional().describe("Stock asset UUID from flux_list_stocks"),
      },
    },
    ({ ticker, assetId }) =>
      runTool(async () => {
        if (!ticker && !assetId) {
          throw new FluxApiError(400, "VALIDATION_FAILED", "Provide either ticker or assetId");
        }
        return resolveStockAssetId(client, { ticker, assetId });
      }),
  );

  server.registerTool(
    "flux_quote_bridge",
    {
      description:
        "Get a bridge quote between Sui (USDC) and Robinhood Chain (USDG). Amount is in 6-decimal base units (1000000 = 1 USDC/USDG).",
      inputSchema: {
        sourceChain: z.enum(CHAIN_IDS).describe("Source chain: 'sui' or 'robinhood'"),
        destinationChain: z.enum(CHAIN_IDS).describe("Destination chain: 'robinhood' or 'sui'"),
        amount: z.string().regex(/^\d+$/).describe("Amount in base units (6 decimals, e.g. '1000000' for 1 USDC)"),
        sender: z.string().trim().min(1).describe("Sender wallet address on sourceChain"),
        recipient: z.string().trim().min(1).describe("Recipient wallet address on destinationChain"),
        slippageBps: z.number().int().min(0).max(1000).optional().describe("Optional slippage tolerance in bps (0-1000)"),
      },
    },
    ({ sourceChain, destinationChain, amount, sender, recipient, slippageBps }) =>
      runTool(async () => {
        const deployment = DEPLOYMENTS[config.network];
        const sourceAsset = sourceChain === "sui" ? deployment.suiUsdcCoinType : deployment.robinhood.usdg;
        const destinationAsset = destinationChain === "sui" ? deployment.suiUsdcCoinType : deployment.robinhood.usdg;
        const quotes = await client.requestBridgeQuote({
          sourceChain,
          sourceAsset,
          destinationChain,
          destinationAsset,
          amount,
          sender,
          recipient,
          slippageBps,
        });
        return { quotes };
      }),
  );

  server.registerTool(
    "flux_quote_stock_buy",
    {
      description:
        "Get a quote to buy an RWA stock token on Robinhood Chain using USDC on Sui. Amount is in USDC base units (6 decimals).",
      inputSchema: {
        ticker: z.string().trim().min(1).optional().describe("Stock ticker symbol, e.g. AAPL"),
        assetId: z.string().uuid().optional().describe("Stock asset UUID"),
        amount: z.string().regex(/^\d+$/).describe("USDC amount in base units (6 decimals, e.g. '1000000' = 1 USDC)"),
        sender: z.string().trim().min(1).describe("Sender Sui wallet address (0x...)"),
        recipient: z.string().trim().min(1).describe("Recipient Robinhood Chain EVM address (0x...)"),
        slippageBps: z.number().int().min(10).max(500).optional().describe("Optional slippage in bps (10-500)"),
      },
    },
    ({ ticker, assetId, amount, sender, recipient, slippageBps }) =>
      runTool(async () => {
        const stock = await resolveStockAssetId(client, { ticker, assetId });
        const quote = await client.requestStockBuyQuote({
          assetId: stock.id,
          amount,
          sender,
          recipient,
          slippageBps,
        });
        return { stock: { id: stock.id, symbol: stock.symbol, name: stock.name }, quote };
      }),
  );

  server.registerTool(
    "flux_quote_stock_sell",
    {
      description:
        "Get a quote to sell an RWA stock token on Robinhood Chain back to USDC on Sui. Amount is in stock token base units (usually 18 decimals).",
      inputSchema: {
        ticker: z.string().trim().min(1).optional().describe("Stock ticker symbol, e.g. AAPL"),
        assetId: z.string().uuid().optional().describe("Stock asset UUID"),
        amount: z.string().regex(/^\d+$/).describe("Stock token amount in base units"),
        sender: z.string().trim().min(1).describe("Sender Robinhood Chain EVM address (0x...)"),
        recipient: z.string().trim().min(1).describe("Recipient Sui wallet address (0x...)"),
        slippageBps: z.number().int().min(10).max(500).optional().describe("Optional slippage in bps (10-500)"),
      },
    },
    ({ ticker, assetId, amount, sender, recipient, slippageBps }) =>
      runTool(async () => {
        const stock = await resolveStockAssetId(client, { ticker, assetId });
        const quote = await client.requestStockSellQuote({
          assetId: stock.id,
          amount,
          sender,
          recipient,
          slippageBps,
        });
        return { stock: { id: stock.id, symbol: stock.symbol, name: stock.name }, quote };
      }),
  );

  server.registerTool(
    "flux_prepare_transaction",
    {
      description:
        "Create a non-custodial transaction record from a quoteId and return the unsigned transaction payload for user wallet signing plus the live Activity tracking URL.",
      inputSchema: {
        quoteId: z.string().uuid().describe("Quote UUID returned by a quote tool"),
        idempotencyKey: z
          .string()
          .min(16)
          .max(128)
          .regex(/^[A-Za-z0-9_-]+$/)
          .optional()
          .describe("Optional idempotency key (16-128 chars, alphanumeric/_/-)"),
      },
    },
    ({ quoteId, idempotencyKey }) =>
      runTool(async () => {
        const created = await client.prepareTransaction(quoteId, idempotencyKey);
        return {
          ...created,
          activityUrl: `${config.webUrl}/app/activity/${created.transaction.id}`,
        };
      }),
  );

  server.registerTool(
    "flux_get_transaction",
    {
      description: "Get live status, event timeline, and explorer links for a FLUX transaction by ID.",
      inputSchema: {
        transactionId: z.string().uuid().describe("Transaction UUID"),
      },
    },
    ({ transactionId }) =>
      runTool(async () => {
        const detail = await client.getTransaction(transactionId);
        return {
          ...detail,
          activityUrl: `${config.webUrl}/app/activity/${detail.transaction.id}`,
        };
      }),
  );

  server.registerTool(
    "flux_list_transactions",
    {
      description: "List transaction history for a Sui or Robinhood Chain sender address.",
      inputSchema: {
        sender: z.string().trim().min(1).describe("Sender wallet address (Sui or EVM)"),
        limit: z.number().int().min(1).max(100).optional().describe("Max rows to return (1-100, default 20)"),
      },
    },
    ({ sender, limit }) =>
      runTool(async () => {
        const transactions = await client.listTransactions(sender, limit ?? 20);
        return { count: transactions.length, transactions };
      }),
  );

  server.registerResource(
    "flux-overview",
    "flux://docs/overview",
    {
      description: "Overview of FLUX Protocol cross-chain liquidity and RWA stock buy/sell flows.",
      mimeType: "text/markdown",
    },
    async () => ({
      contents: [
        {
          uri: "flux://docs/overview",
          mimeType: "text/markdown",
          text: [
            "# FLUX Protocol Overview",
            "",
            "- **Bridge (Sui <-> Robinhood Chain):** Moves USDC on Sui to USDG on Robinhood Chain (and back) via Circle CCTP, Uniswap, and Paxos PATH.",
            "- **Buy Stocks (Sui -> Robinhood Chain):** Pay with USDC on Sui, sign once, and receive RWA stock tokens on Robinhood Chain.",
            "- **Sell Stocks (Robinhood Chain -> Sui):** Swap RWA stock tokens into USDG on Robinhood Chain via SellRouter and bridge back to USDC on Sui.",
            "- **Non-custodial MCP:** This MCP server quotes routes, prepares unsigned payloads, and tracks live transaction status without holding user keys.",
          ].join("\n"),
        },
      ],
    }),
  );

  server.registerResource(
    "flux-contracts-mainnet",
    "flux://contracts/mainnet",
    {
      description: "Official FLUX Protocol mainnet contract and token addresses across Sui, Ethereum, and Robinhood Chain.",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "flux://contracts/mainnet",
          mimeType: "application/json",
          text: JSON.stringify(DEPLOYMENTS.mainnet, null, 2),
        },
      ],
    }),
  );

  return server;
}
