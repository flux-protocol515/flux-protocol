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
export function useTransferForm(
  decimals: number,
  destinationChain: ChainId,
  onEdit: () => void,
  balanceBaseUnits?: bigint | null,
) {
  const [amount, setAmountValue] = useState("");
  const [recipientInput, setRecipientInput] = useState({ chain: destinationChain, value: "" });

  const amountBaseUnits = parseAmount(amount, decimals);
  const insufficientBalance = Boolean(
    amountBaseUnits && balanceBaseUnits !== null && balanceBaseUnits !== undefined && BigInt(amountBaseUnits) > balanceBaseUnits,
  );
  const recipient = recipientInput.chain === destinationChain ? recipientInput.value : "";
  const recipientValid = isAddressForChain(destinationChain, recipient);
  const recipientErrMsg = destinationChain === "sui" ? TRANSFER.suiRecipientError : TRANSFER.recipientError;
  return {
    amount,
    recipient,
    amountBaseUnits,
    insufficientBalance,
    recipientValid,
    amountError: amount
      ? !amountBaseUnits
        ? TRANSFER.amountError
        : insufficientBalance
          ? TRANSFER.insufficientBalance
          : undefined
      : undefined,
    recipientError: recipient && !recipientValid ? recipientErrMsg : undefined,
    setAmount(value: string) {
      setAmountValue(value.replace(AMOUNT_INPUT, ""));
      onEdit();
    },
    setRecipient(value: string) {
      setRecipientInput({ chain: destinationChain, value: value.trim() });
      onEdit();
    },
  };
}

export type TransferFormState = ReturnType<typeof useTransferForm>;
