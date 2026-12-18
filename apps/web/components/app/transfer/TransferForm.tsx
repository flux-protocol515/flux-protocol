"use client";
import type { FormEvent } from "react";
import { useWalletConnection } from "@mysten/dapp-kit-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { TRANSFER } from "@/lib/content/app";
import { ACTIVITY_HREF } from "@/lib/content/navigation";
import type { RouteView } from "@flux/domain";
import type { QuoteInput } from "@/lib/api";
import { resolveAction, type TransferAction } from "./transfer-action";
import { TransferEndpoint } from "./TransferEndpoint";
import { TransferSummary } from "./TransferSummary";
import { useQuoteExpiry } from "./useQuoteExpiry";
import { useTransferExecution, type ExecutionState } from "./useTransferExecution";
import { useTransferForm, type TransferFormState } from "./useTransferForm";
import { useTransferRoute } from "./useTransferRoute";
import styles from "./TransferForm.module.css";

type InputProps = { value: string; error?: string; onChange: (value: string) => void };

function AmountInput({ value, error, onChange, symbol }: InputProps & { symbol: string }) {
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
        suffix={symbol}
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

type EndpointsProps = { form: TransferFormState; sourceSymbol: string; destinationSymbol: string };

function TransferEndpoints({ form, sourceSymbol, destinationSymbol }: EndpointsProps) {
  return (
    <>
      <TransferEndpoint label="From" chainId="sui" asset={sourceSymbol}>
        <AmountInput
          value={form.amount}
          error={form.amountError}
          onChange={form.setAmount}
          symbol={sourceSymbol}
        />
      </TransferEndpoint>
      <span className={styles.arrow}>
        <Icon name="arrowDown" size="sm" />
      </span>
      <TransferEndpoint label="To" chainId="robinhood" asset={destinationSymbol}>
        <RecipientInput value={form.recipient} error={form.recipientError} onChange={form.setRecipient} />
      </TransferEndpoint>
    </>
  );
}

function ExecutionNotice({
  state,
  unavailable,
  quoteExpired,
}: {
  state: ExecutionState;
  unavailable: boolean;
  quoteExpired: boolean;
}) {
  if (state.step === "submitted")
    return (
      <Notice tone="success" title={TRANSFER.submitted.title} live>
        <p>{TRANSFER.submitted.body}</p>
        <ButtonLink href={`${ACTIVITY_HREF}/${state.transactionId}`} variant="secondary">
          {TRANSFER.submitted.action}
        </ButtonLink>
      </Notice>
    );
  if (state.step === "failed") return <Notice tone="danger" title={state.message} live />;
  if (state.step === "quoted" && quoteExpired) return <Notice tone="warning" title={TRANSFER.quoteExpired} live />;
  if (unavailable)
    return (
      <Notice tone="warning" title={TRANSFER.unavailable.title} live>
        {TRANSFER.unavailable.body}
      </Notice>
    );
  return null;
}

function quoteInputFor(
  route: RouteView | undefined,
  sender: string | undefined,
  form: TransferFormState,
): QuoteInput | null {
  if (!route || !sender || !form.amountBaseUnits) return null;
  return { route, amount: form.amountBaseUnits, sender, recipient: form.recipient };
}

type Execution = ReturnType<typeof useTransferExecution>;

function runAction(action: TransferAction, execution: Execution, input: QuoteInput | null) {
  const { state } = execution;
  if (action.kind === "reset") execution.reset();
  if (action.kind === "sign" && state.step === "quoted") void execution.sign(state.quote);
  if (action.kind === "quote" && input) void execution.requestQuote(input);
}

const activeQuote = (state: ExecutionState) =>
  state.step === "quoted" || state.step === "signing" ? state.quote : undefined;

function useTransferController() {
  const route = useTransferRoute();
  const connection = useWalletConnection();
  const execution = useTransferExecution();
  const ready = route.status === "ready" ? route.route : undefined;
  const source = ready?.source ?? TRANSFER.sourceAsset;
  const form = useTransferForm(source.decimals, execution.reset);
  const quote = activeQuote(execution.state);
  const expiry = useQuoteExpiry(quote?.expiresAt);
  const action = resolveAction({
    route,
    connected: connection.isConnected,
    form,
    execution: execution.state,
    quoteExpired: expiry.expired,
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    runAction(action, execution, quoteInputFor(ready, connection.account?.address, form));
  };
  return { route, ready, source, form, quote, expiry, action, execution, submit };
}

export function TransferForm() {
  const { route, ready, source, form, quote, expiry, action, execution, submit } = useTransferController();
  return (
    <Panel eyebrow="New transfer" title="Choose what to send">
      <form className={styles.form} onSubmit={submit} noValidate>
        <TransferEndpoints
          form={form}
          sourceSymbol={source.symbol}
          destinationSymbol={ready?.destination.symbol ?? source.symbol}
        />
        <TransferSummary
          amount={form.amountError ? "" : form.amount}
          source={source}
          destination={ready?.destination}
          quote={quote}
          remainingSeconds={expiry.remainingSeconds}
          expired={expiry.expired}
        />
        <Button type="submit" size="lg" block disabled={action.kind === "none"}>
          {action.label}
        </Button>
        <ExecutionNotice
          state={execution.state}
          unavailable={route.status === "unavailable"}
          quoteExpired={expiry.expired}
        />
      </form>
    </Panel>
  );
}
