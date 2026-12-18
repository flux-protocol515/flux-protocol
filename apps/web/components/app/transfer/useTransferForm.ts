"use client";
import { useState } from "react";
import { isAddressForChain, isPositiveBaseUnitAmount, toBaseUnits, type ChainId } from "@flux/domain";
import { TRANSFER } from "@/lib/content/app";

const AMOUNT_INPUT = /[^0-9.]/g;

function parseAmount(amount: string, decimals: number): string | null {
  const baseUnits = toBaseUnits(amount, decimals);
  return baseUnits && isPositiveBaseUnitAmount(baseUnits) ? baseUnits : null;
}

/** Amount and recipient inputs with validation. `onEdit` runs on every change (e.g. to drop a stale quote). */
export function useTransferForm(decimals: number, destinationChain: ChainId, onEdit: () => void) {
  const [amount, setAmountValue] = useState("");
  const [recipient, setRecipientValue] = useState("");

  const amountBaseUnits = parseAmount(amount, decimals);
  const recipientValid = isAddressForChain(destinationChain, recipient);
  const recipientErrMsg = destinationChain === "sui" ? TRANSFER.suiRecipientError : TRANSFER.recipientError;
  return {
    amount,
    recipient,
    amountBaseUnits,
    recipientValid,
    amountError: amount && !amountBaseUnits ? TRANSFER.amountError : undefined,
    recipientError: recipient && !recipientValid ? recipientErrMsg : undefined,
    setAmount(value: string) {
      setAmountValue(value.replace(AMOUNT_INPUT, ""));
      onEdit();
    },
    setRecipient(value: string) {
      setRecipientValue(value.trim());
      onEdit();
    },
  };
}

export type TransferFormState = ReturnType<typeof useTransferForm>;
