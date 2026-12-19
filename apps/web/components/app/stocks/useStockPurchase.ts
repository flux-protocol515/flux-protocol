"use client";
import type { FormEvent } from "react";
import { useWalletConnection } from "@mysten/dapp-kit-react";
import { DEPLOYMENTS, type StockView } from "@flux/domain";
import { TRANSFER } from "@/lib/content/app";
import { STOCKS } from "@/lib/content/stocks";
import { useNetwork } from "../NetworkProvider";
import { STEP_ACTIONS, type TransferAction } from "../transfer/transfer-action";
import { useQuoteExpiry } from "../transfer/useQuoteExpiry";
import { useSourceBalance } from "../transfer/useSourceBalance";
import { useTransferExecution, type ExecutionState } from "../transfer/useTransferExecution";
import { useTransferForm, type TransferFormState } from "../transfer/useTransferForm";

const USDC_DECIMALS = 6;
const LABELS = TRANSFER.labels;

type Readiness = { available: boolean; connected: boolean; form: TransferFormState; aboveLimit: boolean };

/** The first thing the user still has to fix, or null when a quote can be requested. */
function missingLabel({ available, connected, form, aboveLimit }: Readiness): string | null {
  if (!available) return STOCKS.unavailable;
  if (!connected) return LABELS.connect;
  if (!form.amountBaseUnits) return LABELS.amount;
  if (form.insufficientBalance) return LABELS.insufficientBalance;
  if (aboveLimit) return STOCKS.aboveLimit;
  return form.recipientValid ? null : LABELS.recipient;
}

function resolveAction(readiness: Readiness, state: ExecutionState, expired: boolean): TransferAction {
  if (state.step === "submitted" || state.step === "uncertain") return STEP_ACTIONS[state.step];
  const missing = missingLabel(readiness);
  if (missing) return { kind: "none", label: missing };
  if (state.step === "quoted" && expired) return { kind: "quote", label: LABELS.refreshQuote };
  return STEP_ACTIONS[state.step];
}

/** Form, quote and signature for one stock. Payment always starts from the Sui wallet. */
export function useStockPurchase(stock: StockView) {
  const { network } = useNetwork();
  const { isConnected: connected, account } = useWalletConnection();
  const execution = useTransferExecution();
  const { state } = execution;
  const balance = useSourceBalance({
    network,
    sourceChain: "sui",
    sender: account?.address,
    tokenAddress: DEPLOYMENTS[network].suiUsdcCoinType,
    decimals: USDC_DECIMALS,
    refreshKey: state.step === "submitted" ? state.transactionId : undefined,
  });
  const form = useTransferForm(USDC_DECIMALS, "robinhood", execution.discardQuote, balance.balance);
  const quote = state.step === "quoted" || state.step === "signing" ? state.quote : undefined;
  const expiry = useQuoteExpiry(quote?.expiresAt);
  const aboveLimit = Boolean(
    stock.maxOrder && form.amountBaseUnits && BigInt(form.amountBaseUnits) > BigInt(stock.maxOrder),
  );
  const action = resolveAction(
    { available: stock.maxOrder !== null, connected, form, aboveLimit },
    state,
    expiry.expired,
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (action.kind === "reset") execution.reset();
    if (action.kind === "sign" && state.step === "quoted") void execution.sign(state.quote);
    if (action.kind === "quote" && account && form.amountBaseUnits)
      void execution.requestStockQuote({
        stock,
        amount: form.amountBaseUnits,
        sender: account.address,
        recipient: form.recipient,
      });
  };
  return { connected, balance, form, quote, expiry, aboveLimit, action, state, submit };
}
