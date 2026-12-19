import { createHash } from "node:crypto";
import { toBase64 } from "@mysten/sui/utils";
import { CCTP_DOMAINS, type RouteQuote, type TransactionStatus } from "@flux/domain";
import { isHash } from "viem";
import type {
  CrossChainProvider,
  NormalizedTransactionStatus,
  ProviderCapabilities,
  UnsignedTransaction,
} from "../types";
import { CCTP_PATH_PROVIDER_ID } from "./constants";
import { createContext, type CctpPathConfig, type CctpPathContext } from "./context";
import { fetchBurnAttestation, type BurnAttestation } from "./iris";
import { quoteTransfer } from "./quote";
import { buildReverseSourceTransaction, isReverseQuoteRequest, quoteReverseTransfer } from "./reverse";
import { robinhoodSourceStatus } from "./robinhood-source";
import { buildBurnTransaction } from "./sui-burn";
import { parsePayload } from "./terms";

// Leg 1 only: once Circle attests the burn, the keeper takes over (receive, swap, send).
const STATUS_BY_ATTESTATION: Record<BurnAttestation["state"], TransactionStatus> = {
  not_found: "SOURCE_SUBMITTED",
  pending: "SOURCE_CONFIRMED",
  complete: "PROVIDER_PROCESSING",
};

async function buildSource(
  ctx: CctpPathContext,
  quote: RouteQuote,
  sender: string,
): Promise<UnsignedTransaction> {
  const { forwarder } = parsePayload(quote.executionPayload);
  const tx = buildBurnTransaction(ctx.deployment, {
    sender,
    amount: BigInt(quote.inputAmount),
    mintRecipient: forwarder,
  });
  const bytes = await tx.build({ client: ctx.sui });
  return {
    chain: "sui",
    payload: toBase64(bytes),
    payloadHash: createHash("sha256").update(bytes).digest("hex"),
  };
}

async function sourceStatus(ctx: CctpPathContext, digest: string): Promise<NormalizedTransactionStatus> {
  if (isHash(digest)) return robinhoodSourceStatus(ctx, digest);
  const attestation = await fetchBurnAttestation(ctx.deployment.irisApiUrl, CCTP_DOMAINS.sui, digest);
  return { status: STATUS_BY_ATTESTATION[attestation.state], sourceTxHash: digest, raw: attestation };
}

function capabilitiesFor(ctx: CctpPathContext) {
  const suiUsdc = {
    chain: "sui" as const,
    symbol: "USDC",
    tokenAddress: ctx.deployment.suiUsdcCoinType,
    decimals: 6,
  };
  const rhUsdg = {
    chain: "robinhood" as const,
    symbol: "USDG",
    tokenAddress: ctx.deployment.robinhood.usdg,
    decimals: 6,
  };
  const routes: ProviderCapabilities["routes"] = [{ source: suiUsdc, destination: rhUsdg }];
  if (ctx.reverseForwarderFactory) routes.push({ source: rhUsdg, destination: suiUsdc });
  return {
    providerId: CCTP_PATH_PROVIDER_ID,
    providerName: "Circle CCTP + Uniswap + Paxos PATH",
    routes,
    supportsRefund: true,
  };
}

/** Bidirectional: Sui USDC <-> Robinhood Chain USDG via Circle CCTP V2, Uniswap V3, and Paxos PATH. */
export function createCctpPathProvider(config: CctpPathConfig): CrossChainProvider {
  const ctx = createContext(config);
  return {
    id: CCTP_PATH_PROVIDER_ID,
    getCapabilities: async () => capabilitiesFor(ctx),
    getQuote: (request) =>
      isReverseQuoteRequest(ctx, request) ? quoteReverseTransfer(ctx, request) : quoteTransfer(ctx, request),
    buildSourceTransaction: async (quote, sender) =>
      quote.sourceChain === "robinhood"
        ? buildReverseSourceTransaction(ctx, quote)
        : buildSource(ctx, quote, sender),
    getTransactionStatus: (digest) => sourceStatus(ctx, digest),
  };
}
