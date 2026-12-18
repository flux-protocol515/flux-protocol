import type {
  ApiErrorBody,
  TransactionEventView,
  QuoteView,
  RouteView,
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

export const api = {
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
