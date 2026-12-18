"use client";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { TRANSFER } from "@/lib/content/app";
import { TransferEndpoint } from "./TransferEndpoint";
import { TransferSummary } from "./TransferSummary";
import { useTransferForm } from "./useTransferForm";
import styles from "./TransferForm.module.css";

type InputProps = { value: string; error?: string; onChange: (value: string) => void };

function AmountInput({ value, error, onChange }: InputProps) {
  return (
    <Field id="amount" label="Amount" hint={TRANSFER.amountHint} error={error}>
      <TextInput
        id="amount"
        size="lg"
        inputMode="decimal"
        placeholder="0.00"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        invalid={Boolean(error)}
        suffix={TRANSFER.asset.symbol}
      />
    </Field>
  );
}

function RecipientInput({ value, error, onChange }: InputProps) {
  return (
    <Field id="recipient" label="Recipient address" hint={TRANSFER.recipientHint} error={error}>
      <TextInput
        id="recipient"
        placeholder="0x…"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        invalid={Boolean(error)}
      />
    </Field>
  );
}

export function TransferForm() {
  const form = useTransferForm();
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    form.requestQuote();
  };

  return (
    <Panel eyebrow="New transfer" title="Choose what to send">
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <TransferEndpoint label="From" chainId="sui" asset={TRANSFER.asset.symbol}>
          <AmountInput value={form.amount} error={form.amountError} onChange={form.setAmount} />
        </TransferEndpoint>
        <span className={styles.arrow}>
          <Icon name="arrowDown" size="sm" />
        </span>
        <TransferEndpoint label="To" chainId="robinhood" asset={TRANSFER.asset.symbol}>
          <RecipientInput value={form.recipient} error={form.recipientError} onChange={form.setRecipient} />
        </TransferEndpoint>
        <TransferSummary amount={form.amountError ? "" : form.amount} />
        <Button type="submit" size="lg" block disabled={!form.canSubmit}>
          {form.submitLabel}
        </Button>
        {form.result === "unavailable" && (
          <Notice tone="warning" title={TRANSFER.unavailable.title} live>
            {TRANSFER.unavailable.body}
          </Notice>
        )}
      </form>
    </Panel>
  );
}
