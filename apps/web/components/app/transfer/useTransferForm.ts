"use client";
import { useState } from "react";
import { isEvmAddress, isPositiveBaseUnitAmount, toBaseUnits } from "@flux/domain";
import { TRANSFER } from "@/lib/content/app";

const AMOUNT_INPUT = /[^0-9.]/g;

export type TransferResult = "idle" | "unavailable";

function parseAmount(amount: string): string | null {
  const baseUnits = toBaseUnits(amount, TRANSFER.asset.decimals);
  return baseUnits && isPositiveBaseUnitAmount(baseUnits) ? baseUnits : null;
}

/** Tells the user what is still missing, in the order they fill the form. */
function submitLabel(amountValid: boolean, recipientValid: boolean): string {
  if (!amountValid) return "Enter an amount";
  if (!recipientValid) return "Enter a recipient address";
  return "Get quote";
}

/**
 * Form state for a Sui to Robinhood Chain transfer.
 * Until a provider passes Phase 0, a quote request ends in the honest "unavailable" result.
 */
export function useTransferForm() {
  const [amount, setAmountValue] = useState("");
  const [recipient, setRecipientValue] = useState("");
  const [result, setResult] = useState<TransferResult>("idle");

  const amountBaseUnits = parseAmount(amount);
  const recipientValid = isEvmAddress(recipient);
  const canSubmit = amountBaseUnits !== null && recipientValid;

  const resetResult = () => setResult("idle");
  return {
    amount,
    recipient,
    result,
    canSubmit,
    submitLabel: submitLabel(amountBaseUnits !== null, recipientValid),
    amountError: amount && !amountBaseUnits ? TRANSFER.amountError : undefined,
    recipientError: recipient && !recipientValid ? TRANSFER.recipientError : undefined,
    setAmount(value: string) {
      setAmountValue(value.replace(AMOUNT_INPUT, ""));
      resetResult();
    },
    setRecipient(value: string) {
      setRecipientValue(value.trim());
      resetResult();
    },
    requestQuote() {
      if (canSubmit) setResult("unavailable");
    },
  };
}
