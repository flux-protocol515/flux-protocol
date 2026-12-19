"use client";
import { useCallback, useState } from "react";
import { useDAppKit } from "@mysten/dapp-kit-react";
import { useAccount, usePublicClient, useSendTransaction, useSignTypedData, useSwitchChain } from "wagmi";
import type { ChainId, QuoteView } from "@flux/domain";
import { api, ApiRequestError, type QuoteInput, type StockQuoteInput } from "@/lib/api";
import type { EvmSigner } from "@/lib/evm";
import { TRANSFER } from "@/lib/content/app";
import { STOCKS } from "@/lib/content/stocks";
import { isUserRejection, TransferError, UncertainSubmissionError } from "@/lib/transfer-errors";
import { recordSource, signSource, type SourceWallets, type SubmittedTransfer } from "./sign-source";

export type { SubmittedTransfer };

export type ExecutionState =
  | { step: "idle" }
  | { step: "quoting" }
  | { step: "quoted"; quote: QuoteView }
  | { step: "signing"; quote: QuoteView }
  | ({ step: "submitted"; sourceRecorded: boolean } & SubmittedTransfer)
  | { step: "uncertain"; sourceChain: ChainId; sourceTxHash?: string }
  | { step: "failed"; message: string };

function quoteErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError && error.code !== "PROVIDER_UNAVAILABLE") return error.message;
  return TRANSFER.noQuote;
}

function signFailure(error: unknown): ExecutionState {
  if (error instanceof UncertainSubmissionError)
    return { step: "uncertain", sourceChain: error.sourceChain, sourceTxHash: error.sourceTxHash };
  if (error instanceof TransferError || error instanceof ApiRequestError)
    return { step: "failed", message: error.message };
  return { step: "failed", message: isUserRejection(error) ? TRANSFER.rejected : TRANSFER.notStarted };
}

function matchesInput(quote: QuoteView, { route, amount }: QuoteInput): boolean {
  return (
    quote.sourceChain === route.source.chain &&
    quote.destinationChain === route.destination.chain &&
    quote.sourceAsset === route.source.tokenAddress &&
    quote.destinationAsset === route.destination.tokenAddress &&
    quote.inputAmount === amount
  );
}

async function fetchQuote(input: QuoteInput): Promise<ExecutionState> {
  try {
    const [best] = await api.requestQuotes(input);
    if (!best) return { step: "failed", message: TRANSFER.noQuote };
    if (!matchesInput(best, input)) return { step: "failed", message: TRANSFER.quoteMismatch };
    return { step: "quoted", quote: best };
  } catch (error) {
    return { step: "failed", message: quoteErrorMessage(error) };
  }
}

async function fetchStockQuote(input: StockQuoteInput): Promise<ExecutionState> {
  try {
    const quote = await api.requestStockQuote(input);
    const matches =
      quote.sourceChain === "sui" &&
      quote.destinationAsset.toLowerCase() === input.stock.tokenAddress &&
      quote.inputAmount === input.amount;
    return matches ? { step: "quoted", quote } : { step: "failed", message: TRANSFER.quoteMismatch };
  } catch (error) {
    return { step: "failed", message: error instanceof ApiRequestError ? error.message : STOCKS.quoteFailed };
  }
}

async function executeQuote(wallets: SourceWallets, quote: QuoteView): Promise<ExecutionState> {
  try {
    const transfer = await signSource(wallets, quote);
    const sourceRecorded = await recordSource(transfer.transactionId, transfer.sourceTxHash);
    return { step: "submitted", ...transfer, sourceRecorded };
  } catch (error) {
    return signFailure(error);
  }
}

async function fetchStockSellQuote(input: StockQuoteInput): Promise<ExecutionState> {
  try {
    const quote = await api.requestStockSellQuote(input);
    return quote.sourceAsset === input.stock.tokenAddress && quote.inputAmount === input.amount
      ? { step: "quoted", quote }
      : { step: "failed", message: TRANSFER.quoteMismatch };
  } catch (error) {
    return { step: "failed", message: quoteErrorMessage(error) };
  }
}

/** Quote, sign and submit using Sui wallet or RainbowKit/wagmi EVM wallet. */
export function useTransferExecution() {
  const sui = useDAppKit();
  const { address: evmOwner } = useAccount();
  const publicClient = usePublicClient();
  const { switchChainAsync } = useSwitchChain();
  const { sendTransactionAsync } = useSendTransaction();
  const { signTypedDataAsync } = useSignTypedData();
  const [state, setState] = useState<ExecutionState>({ step: "idle" });
  const reset = useCallback(() => setState({ step: "idle" }), []);
  /** Form edits drop the quote, but not the warning that a transfer may already be on its way. */
  const discardQuote = useCallback(
    () => setState((current) => (current.step === "uncertain" ? current : { step: "idle" })),
    [],
  );

  async function runQuote(fetch: () => Promise<ExecutionState>) {
    setState({ step: "quoting" });
    setState(await fetch());
  }

  async function sign(quote: QuoteView) {
    setState({ step: "signing", quote });
    const evm = {
      owner: evmOwner,
      switchChain: async (chainId: number) => void (await switchChainAsync({ chainId })),
      sendTransaction: sendTransactionAsync,
      readContract: publicClient
        ? (params: Parameters<NonNullable<EvmSigner["readContract"]>>[0]) =>
            publicClient.readContract(params) as Promise<string | bigint>
        : undefined,
      signTypedData: signTypedDataAsync,
    };
    setState(await executeQuote({ sui, evm }, quote));
  }

  return {
    state,
    reset,
    discardQuote,
    requestQuote: (input: QuoteInput) => runQuote(() => fetchQuote(input)),
    requestStockQuote: (input: StockQuoteInput) => runQuote(() => fetchStockQuote(input)),
    requestStockSellQuote: (input: StockQuoteInput) => runQuote(() => fetchStockSellQuote(input)),
    sign,
  };
}
