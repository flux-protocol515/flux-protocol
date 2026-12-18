"use client";
import { useCallback, useState } from "react";
import { useDAppKit } from "@mysten/dapp-kit-react";
import { Transaction } from "@mysten/sui/transactions";
import type { QuoteView } from "@flux/domain";
import { api, ApiRequestError, type QuoteInput } from "@/lib/api";
import { TRANSFER } from "@/lib/content/app";

export type ExecutionState =
  | { step: "idle" }
  | { step: "quoting" }
  | { step: "quoted"; quote: QuoteView }
  | { step: "signing"; quote: QuoteView }
  | { step: "submitted"; transactionId: string }
  | { step: "failed"; message: string };

type WalletKit = ReturnType<typeof useDAppKit>;

function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) return error.message;
  const text = error instanceof Error ? error.message : "";
  return /reject|denied|cancel/i.test(text) ? TRANSFER.rejected : text || TRANSFER.noQuote;
}

/** The API must quote exactly what the user asked for before the wallet is ever opened. */
function matchesInput(quote: QuoteView, { route, amount }: QuoteInput): boolean {
  return (
    quote.sourceAsset === route.source.tokenAddress &&
    quote.destinationAsset === route.destination.tokenAddress &&
    quote.inputAmount === amount
  );
}

async function signAndSubmit(walletKit: WalletKit, quote: QuoteView): Promise<string> {
  const { transaction, unsignedTransaction } = await api.createTransaction(quote.id, crypto.randomUUID());
  if (!unsignedTransaction || unsignedTransaction.chain !== "sui") throw new Error(TRANSFER.quoteMismatch);
  const result = await walletKit.signAndExecuteTransaction({
    transaction: Transaction.from(unsignedTransaction.payload),
  });
  const executed = result.$kind === "Transaction" ? result.Transaction : result.FailedTransaction;
  // Recorded even when it failed, so the transfer shows the right outcome in Activity.
  await api.submitSource(transaction.id, executed.digest);
  if (result.$kind === "FailedTransaction") throw new Error(TRANSFER.failedOnSui);
  return transaction.id;
}

/** Quote, sign and submit. Each step is reflected in `state` so the form can guide the user. */
export function useTransferExecution() {
  const walletKit = useDAppKit();
  const [state, setState] = useState<ExecutionState>({ step: "idle" });
  const reset = useCallback(() => setState({ step: "idle" }), []);

  async function requestQuote(input: QuoteInput) {
    setState({ step: "quoting" });
    try {
      const [best] = await api.requestQuotes(input);
      if (!best) return setState({ step: "failed", message: TRANSFER.noQuote });
      setState(
        matchesInput(best, input)
          ? { step: "quoted", quote: best }
          : { step: "failed", message: TRANSFER.quoteMismatch },
      );
    } catch (error) {
      setState({ step: "failed", message: errorMessage(error) });
    }
  }

  async function sign(quote: QuoteView) {
    setState({ step: "signing", quote });
    try {
      setState({ step: "submitted", transactionId: await signAndSubmit(walletKit, quote) });
    } catch (error) {
      setState({ step: "failed", message: errorMessage(error) });
    }
  }

  return { state, reset, requestQuote, sign };
}
