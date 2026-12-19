import type {
  ApiErrorBody,
  TransactionEventView,
  QuoteView,
  RouteView,
  StockView,
  TransactionView,
  UnsignedTransactionView,
} from "@flux/domain";
import { getActiveNetworkConfig } from "./network";

// Browser client for the FLUX API. The API is the only backend the browser talks to.

export class ApiRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(new URL(`/api/v1${path}`, getActiveNetworkConfig().apiUrl), {
    ...init,
    headers: { "content-type": "application/json", ...init.headers },
  });
  return readBody<T>(response);
}

async function readBody<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (body as ApiErrorBody | null)?.error;
    throw new ApiRequestError(
      error?.code ?? "INTERNAL_ERROR",
      error?.message ?? "Something went wrong. Try again.",
    );
  }
  return (body as { data: T }).data;
}

const post = <T>(path: string, payload: unknown, headers?: HeadersInit) =>
  request<T>(path, { method: "POST", body: JSON.stringify(payload), headers });

export type QuoteInput = {
  route: RouteView;
  amount: string;
  sender: string;
  recipient: string;
};

export type CreatedTransaction = {
  transaction: TransactionView;
  unsignedTransaction: UnsignedTransactionView | null;
};

export type TransactionDetail = { transaction: TransactionView; events: TransactionEventView[] };

export type StockQuoteInput = { stock: StockView; amount: string; sender: string; recipient: string };

/**
 * Stock quotes go through our own site instead of straight to the API, because only the edge in
 * front of the site knows the visitor's country.
 */
async function requestStockQuote({ stock, ...input }: StockQuoteInput): Promise<QuoteView> {
  const response = await fetch("/api/rwa/quotes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ assetId: stock.id, ...input }),
  });
  return readBody<QuoteView>(response);
}

async function requestStockSellQuote({ stock, ...input }: StockQuoteInput): Promise<QuoteView> {
  const response = await fetch("/api/rwa/sell-quotes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ assetId: stock.id, ...input }),
  });
  return readBody<QuoteView>(response);
}

export const api = {
  listStocks: () => request<StockView[]>("/rwa/assets"),
  requestStockQuote,
  requestStockSellQuote,
  listRoutes: () => request<RouteView[]>("/routes"),
  requestQuotes: ({ route, amount, sender, recipient }: QuoteInput) =>
    post<QuoteView[]>("/quotes", {
      sourceChain: route.source.chain,
      sourceAsset: route.source.tokenAddress,
      destinationChain: route.destination.chain,
      destinationAsset: route.destination.tokenAddress,
      amount,
      sender,
      recipient,
    }),
  createTransaction: (quoteId: string, idempotencyKey: string) =>
    post<CreatedTransaction>("/transactions", { quoteId }, { "Idempotency-Key": idempotencyKey }),
  getTransaction: (id: string) => request<TransactionDetail>(`/transactions/${encodeURIComponent(id)}`),
  listTransactions: (sender: string) =>
    request<TransactionView[]>(`/transactions?${new URLSearchParams({ sender, limit: "50" })}`),
  submitSource: (transactionId: string, sourceTxHash: string) =>
    post<TransactionView>(`/transactions/${transactionId}/source`, { sourceTxHash }),
};
