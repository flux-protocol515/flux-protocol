import { randomUUID } from "node:crypto";
import type {
  ApiErrorBody,
  AssetView,
  ChainId,
  QuoteView,
  RouteView,
  StockView,
  TransactionEventView,
  TransactionView,
  UnsignedTransactionView,
} from "@flux/domain";
import type { McpConfig } from "./config";

export class FluxApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "FluxApiError";
  }
}

export type CreatedTransaction = {
  transaction: TransactionView;
  unsignedTransaction: UnsignedTransactionView | null;
};

export type TransactionDetail = {
  transaction: TransactionView;
  events: TransactionEventView[];
};

export type BridgeQuoteInput = {
  sourceChain: ChainId;
  sourceAsset: string;
  destinationChain: ChainId;
  destinationAsset: string;
  amount: string;
  sender: string;
  recipient: string;
  slippageBps?: number;
};

export type StockQuoteInput = {
  assetId: string;
  amount: string;
  sender: string;
  recipient: string;
  slippageBps?: number;
};

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (body as ApiErrorBody | null)?.error;
    throw new FluxApiError(
      response.status,
      error?.code ?? "API_ERROR",
      error?.message ?? `FLUX API responded with HTTP ${response.status}`,
    );
  }
  return (body as { data: T }).data;
}

export class FluxApiClient {
  constructor(private readonly config: McpConfig) {}

  private async requestApi<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${this.config.apiUrl}/api/v1${path}`, {
      ...init,
      headers: { "content-type": "application/json", ...init.headers },
    });
    return parseJsonResponse<T>(response);
  }

  private async requestStockEdge<T>(apiPath: string, webProxyPath: string, payload: unknown): Promise<T> {
    if (this.config.stockEdgeSecret) {
      return this.requestApi<T>(apiPath, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: { "x-flux-stock-secret": this.config.stockEdgeSecret },
      });
    }
    const response = await fetch(`${this.config.webUrl}${webProxyPath}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return parseJsonResponse<T>(response);
  }

  listAssets() {
    return this.requestApi<AssetView[]>("/assets");
  }

  listRoutes() {
    return this.requestApi<RouteView[]>("/routes");
  }

  listStocks() {
    return this.requestApi<StockView[]>("/rwa/assets");
  }

  requestBridgeQuote(input: BridgeQuoteInput) {
    return this.requestApi<QuoteView[]>("/quotes", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  requestStockBuyQuote(input: StockQuoteInput) {
    return this.requestStockEdge<QuoteView>("/rwa/quotes", "/api/rwa/quotes", input);
  }

  requestStockSellQuote(input: StockQuoteInput) {
    return this.requestStockEdge<QuoteView>("/rwa/sell-quotes", "/api/rwa/sell-quotes", input);
  }

  prepareTransaction(quoteId: string, idempotencyKey: string = randomUUID()) {
    return this.requestApi<CreatedTransaction>("/transactions", {
      method: "POST",
      body: JSON.stringify({ quoteId }),
      headers: { "idempotency-key": idempotencyKey },
    });
  }

  getTransaction(id: string) {
    return this.requestApi<TransactionDetail>(`/transactions/${encodeURIComponent(id)}`);
  }

  listTransactions(sender: string, limit = 20) {
    const query = new URLSearchParams({ sender, limit: String(limit) });
    return this.requestApi<TransactionView[]>(`/transactions?${query.toString()}`);
  }
}
