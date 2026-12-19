"use client";
import type { FormEvent } from "react";
import { useAccount } from "wagmi";
import type { StockView } from "@flux/domain";
import { TRANSFER } from "@/lib/content/app";
import { STOCKS } from "@/lib/content/stocks";
import { useNetwork } from "../NetworkProvider";
import { STEP_ACTIONS, type TransferAction } from "../transfer/transfer-action";
import { useQuoteExpiry } from "../transfer/useQuoteExpiry";
import { useSourceBalance } from "../transfer/useSourceBalance";
import { useTransferExecution, type ExecutionState } from "../transfer/useTransferExecution";
import { useTransferForm, type TransferFormState } from "../transfer/useTransferForm";

const LABELS = TRANSFER.labels;

function missingLabel(available: boolean, connected: boolean, form: TransferFormState): string | null {
  if (!available) return STOCKS.unavailable;
  if (!connected) return LABELS.connectEvm;
  if (!form.amountBaseUnits) return LABELS.amount;
  if (form.insufficientBalance) return LABELS.insufficientBalance;
  return form.recipientValid ? null : LABELS.recipient;
}

function resolveAction(
  available: boolean,
  connected: boolean,
  form: TransferFormState,
  state: ExecutionState,
  expired: boolean,
): TransferAction {
  if (state.step === "submitted" || state.step === "uncertain") return STEP_ACTIONS[state.step];
  const missing = missingLabel(available, connected, form);
  if (missing) return { kind: "none", label: missing };
  if (state.step === "quoted" && expired) return { kind: "quote", label: LABELS.refreshQuote };
  return STEP_ACTIONS[state.step];
}

/** Form, quote and signature for selling one stock on Robinhood Chain into USDC on Sui. */
export function useStockSell(stock: StockView) {
  const { network } = useNetwork();
  const { isConnected: connected, address } = useAccount();
  const execution = useTransferExecution();
  const { state } = execution;
  const balance = useSourceBalance({
    network,
    sourceChain: "robinhood",
    sender: address,
    tokenAddress: stock.tokenAddress,
    decimals: stock.decimals,
    refreshKey: state.step === "submitted" ? state.transactionId : undefined,
  });
  const form = useTransferForm(stock.decimals, "sui", execution.discardQuote, balance.balance);
  const quote = state.step === "quoted" || state.step === "signing" ? state.quote : undefined;
  const expiry = useQuoteExpiry(quote?.expiresAt);
  const action = resolveAction(stock.maxOrder !== null, connected, form, state, expiry.expired);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (action.kind === "reset") execution.reset();
    if (action.kind === "sign" && state.step === "quoted") void execution.sign(state.quote);
    if (action.kind === "quote" && address && form.amountBaseUnits)
      void execution.requestStockSellQuote({
        stock,
        amount: form.amountBaseUnits,
        sender: address,
        recipient: form.recipient,
      });
  };
  return { connected, balance, form, quote, expiry, action, state, submit };
}
