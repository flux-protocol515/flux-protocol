import { ERROR_CODES, rankQuotes, type QuoteRequest, type QuoteView, type RouteQuote } from "@flux/domain";
import type { Json, ProvidersRepository, QuotesRepository, RoutesRepository } from "@flux/db";
import type { CrossChainProvider, ProviderRegistry } from "@flux/providers";
import { AppError } from "../errors";
import { hashPayload } from "../lib/payload-hash";
import { readStoredQuote } from "./stored-quote";
import { toQuoteView } from "./views";

export type QuoteServiceDeps = {
  registry: ProviderRegistry;
  routes: RoutesRepository;
  providers: ProvidersRepository;
  quotes: QuotesRepository;
  now?: () => Date;
};

/** Adapters allowed to quote this pair: route enabled, provider enabled, adapter registered. */
async function eligibleAdapters(
  deps: QuoteServiceDeps,
  request: QuoteRequest,
): Promise<CrossChainProvider[]> {
  const [routes, providers] = await Promise.all([
    deps.routes.listEnabledForPair(request),
    deps.providers.listEnabled(),
  ]);
  const enabled = new Set(providers.map((provider) => provider.id));
  return routes
    .filter((route) => enabled.has(route.provider_id))
    .flatMap((route) => deps.registry.get(route.provider_id) ?? []);
}

/** A provider must quote exactly what was asked; anything else is discarded. */
function matchesRequest(quote: RouteQuote, request: QuoteRequest, providerId: string): boolean {
  return (
    quote.providerId === providerId &&
    quote.sourceChain === request.sourceChain &&
    quote.sourceAsset === request.sourceAsset &&
    quote.destinationChain === request.destinationChain &&
    quote.destinationAsset === request.destinationAsset &&
    quote.inputAmount === request.amount
  );
}

/** Asks every adapter in parallel. One failing provider does not fail the request. */
async function collectQuotes(adapters: CrossChainProvider[], request: QuoteRequest): Promise<RouteQuote[]> {
  const results = await Promise.allSettled(adapters.map((adapter) => adapter.getQuote(request)));
  return results.flatMap((result, index) => {
    const providerId = adapters[index]?.id ?? "";
    if (result.status === "rejected") return [];
    return result.value.filter((quote) => matchesRequest(quote, request, providerId));
  });
}

export async function persistQuote(
  quotes: QuotesRepository,
  request: Pick<QuoteRequest, "sender" | "recipient">,
  quote: RouteQuote,
) {
  const payload = JSON.parse(JSON.stringify(quote)) as Json;
  const row = await quotes.create({
    provider_id: quote.providerId,
    source_chain: quote.sourceChain,
    source_asset: quote.sourceAsset,
    destination_chain: quote.destinationChain,
    destination_asset: quote.destinationAsset,
    input_amount: quote.inputAmount,
    expected_output: quote.expectedOutput,
    minimum_output: quote.minimumOutput ?? null,
    fee_data: quote.estimatedFee ? { estimatedFee: quote.estimatedFee, fees: quote.fees ?? [] } : null,
    route_payload: payload,
    payload_hash: hashPayload(payload),
    expires_at: quote.expiresAt ?? null,
    sender: request.sender,
    recipient: request.recipient,
  });
  return row.id;
}

export function createQuoteService(deps: QuoteServiceDeps) {
  const now = deps.now ?? (() => new Date());
  return {
    /** Fetches, ranks and stores quotes. The best one comes first. */
    async requestQuotes(request: QuoteRequest): Promise<QuoteView[]> {
      const adapters = await eligibleAdapters(deps, request);
      if (adapters.length === 0)
        throw new AppError(ERROR_CODES.ROUTE_NOT_SUPPORTED, "No enabled route for this asset pair", 422);
      const ranked = rankQuotes(await collectQuotes(adapters, request), { now: now() });
      if (ranked.length === 0)
        throw new AppError(ERROR_CODES.PROVIDER_UNAVAILABLE, "No provider returned a usable quote", 503);
      return Promise.all(
        ranked.map(async ({ quote, labels }) =>
          toQuoteView(await persistQuote(deps.quotes, request, quote), quote, labels),
        ),
      );
    },

    async getQuote(id: string): Promise<QuoteView> {
      const row = await deps.quotes.findById(id);
      if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, "Quote not found", 404);
      return toQuoteView(row.id, readStoredQuote(row));
    },
  };
}

export type QuoteService = ReturnType<typeof createQuoteService>;
