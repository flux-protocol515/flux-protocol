import {
  ERROR_CODES,
  isQuoteExpired,
  type TransactionEventView,
  type TransactionView,
  type UnsignedTransactionView,
} from "@flux/domain";
import {
  isUniqueViolation,
  type QuoteRow,
  type QuotesRepository,
  type TransactionEventsRepository,
  type TransactionRow,
  type TransactionsRepository,
} from "@flux/db";
import type { ProviderRegistry } from "@flux/providers";
import { AppError } from "../errors";
import { readStoredQuote } from "./stored-quote";
import { toEventView, toTransactionView } from "./views";

export type TransactionServiceDeps = {
  registry: ProviderRegistry;
  quotes: QuotesRepository;
  transactions: TransactionsRepository;
  events: TransactionEventsRepository;
  now?: () => Date;
};

export type CreateTransactionInput = { quoteId: string; idempotencyKey: string };

export type CreatedTransaction = {
  transaction: TransactionView;
  /** Present while the transaction waits for the user's signature. */
  unsignedTransaction: UnsignedTransactionView | null;
};

const notFound = (what: string) => new AppError(ERROR_CODES.NOT_FOUND, `${what} not found`, 404);

async function loadQuote(quotes: QuotesRepository, quoteId: string): Promise<QuoteRow> {
  const row = await quotes.findById(quoteId);
  if (!row) throw notFound("Quote");
  return row;
}

/** Re-validates the approved quote and asks its provider for the transaction the user will sign. */
async function prepareSourceTransaction(
  deps: TransactionServiceDeps,
  row: QuoteRow,
): Promise<UnsignedTransactionView> {
  const quote = readStoredQuote(row);
  if (isQuoteExpired(quote, deps.now?.() ?? new Date()))
    throw new AppError(ERROR_CODES.QUOTE_EXPIRED, "Quote has expired. Request a new one.", 410);
  const adapter = deps.registry.get(row.provider_id);
  if (!adapter) throw new AppError(ERROR_CODES.PROVIDER_UNAVAILABLE, "Provider is not available", 503);
  const unsigned = await adapter.buildSourceTransaction(quote, row.sender);
  if (unsigned.chain !== quote.sourceChain)
    throw new AppError(
      ERROR_CODES.PAYLOAD_MISMATCH,
      "Provider returned a transaction for the wrong chain",
      409,
    );
  return unsigned;
}

/** Moves a fresh transaction to AWAITING_USER_SIGNATURE, recording each step as an event. */
async function markReadyToSign(
  transactions: TransactionsRepository,
  row: TransactionRow,
  payloadHash: string,
) {
  const ready = await transactions.transition({ id: row.id, from: "CREATED", to: "QUOTE_READY" });
  return transactions.transition({
    id: ready.id,
    from: "QUOTE_READY",
    to: "AWAITING_USER_SIGNATURE",
    payload: { payloadHash },
  });
}

async function insertTransaction(deps: TransactionServiceDeps, quote: QuoteRow, idempotencyKey: string) {
  return deps.transactions.create({
    quote_id: quote.id,
    provider_id: quote.provider_id,
    idempotency_key: idempotencyKey,
    sender: quote.sender,
    recipient: quote.recipient,
    destination_asset: quote.destination_asset,
  });
}

/** Same key, same quote: returns the existing transaction instead of creating a second one. */
async function replay(
  deps: TransactionServiceDeps,
  existing: TransactionRow,
  quoteId: string,
): Promise<CreatedTransaction> {
  if (existing.quote_id !== quoteId)
    throw new AppError(
      ERROR_CODES.IDEMPOTENCY_CONFLICT,
      "Idempotency-Key was already used for another quote",
      409,
    );
  const waiting = existing.status === "AWAITING_USER_SIGNATURE";
  const unsigned = waiting
    ? await prepareSourceTransaction(deps, await loadQuote(deps.quotes, quoteId))
    : null;
  return { transaction: toTransactionView(existing), unsignedTransaction: unsigned };
}

async function createTransaction(
  deps: TransactionServiceDeps,
  { quoteId, idempotencyKey }: CreateTransactionInput,
): Promise<CreatedTransaction> {
  const existing = await deps.transactions.findByIdempotencyKey(idempotencyKey);
  if (existing) return replay(deps, existing, quoteId);
  const quote = await loadQuote(deps.quotes, quoteId);
  const unsigned = await prepareSourceTransaction(deps, quote);
  try {
    const row = await insertTransaction(deps, quote, idempotencyKey);
    const ready = await markReadyToSign(deps.transactions, row, unsigned.payloadHash);
    return { transaction: toTransactionView(ready), unsignedTransaction: unsigned };
  } catch (error) {
    // A parallel request with the same key won the race: answer like a replay.
    const winner = isUniqueViolation(error)
      ? await deps.transactions.findByIdempotencyKey(idempotencyKey)
      : null;
    if (winner) return replay(deps, winner, quoteId);
    throw error;
  }
}

/** Records the signed source transaction. Repeating the call with the same digest is a no-op. */
async function submitSource(
  deps: TransactionServiceDeps,
  id: string,
  sourceTxHash: string,
): Promise<TransactionView> {
  const row = await deps.transactions.findById(id);
  if (!row) throw notFound("Transaction");
  if (row.source_tx_hash === sourceTxHash) return toTransactionView(row);
  if (row.status !== "AWAITING_USER_SIGNATURE")
    throw new AppError(ERROR_CODES.INVALID_TRANSITION, "Transaction is not waiting for a signature", 409);
  const submitted = await deps.transactions.transition({
    id,
    from: "AWAITING_USER_SIGNATURE",
    to: "SOURCE_SUBMITTED",
    payload: { sourceTxHash },
  });
  return toTransactionView(submitted);
}

async function getTransaction(
  deps: TransactionServiceDeps,
  id: string,
): Promise<{ transaction: TransactionView; events: TransactionEventView[] }> {
  const row = await deps.transactions.findById(id);
  if (!row) throw notFound("Transaction");
  const [events, quote] = await Promise.all([
    deps.events.listByTransaction(id),
    deps.quotes.findById(row.quote_id),
  ]);
  return {
    transaction: toTransactionView(row, quote?.source_asset ?? null),
    events: events.map(toEventView),
  };
}

export function createTransactionService(deps: TransactionServiceDeps) {
  return {
    create: (input: CreateTransactionInput) => createTransaction(deps, input),
    get: (id: string) => getTransaction(deps, id),
    submitSource: (id: string, sourceTxHash: string) => submitSource(deps, id, sourceTxHash),
    async listBySender(sender: string, limit: number): Promise<TransactionView[]> {
      const rows = await deps.transactions.listBySender(sender, limit);
      const sourceAssets = await deps.quotes.findSourceAssets?.(rows.map((r) => r.quote_id));
      return rows.map((row) => toTransactionView(row, sourceAssets?.get(row.quote_id) ?? null));
    },
  };
}

export type TransactionService = ReturnType<typeof createTransactionService>;
