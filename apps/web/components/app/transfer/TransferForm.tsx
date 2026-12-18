"use client";
import type { FormEvent } from "react";
import { useWalletConnection } from "@mysten/dapp-kit-react";
import { useAccount } from "wagmi";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { TRANSFER } from "@/lib/content/app";
import { ACTIVITY_HREF } from "@/lib/content/navigation";
import type { ChainId, RouteView } from "@flux/domain";
import { cx } from "@/lib/cx";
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

function RecipientInput({
  value,
  error,
  onChange,
  destinationChain,
}: InputProps & { destinationChain: ChainId }) {
  const hint = destinationChain === "sui" ? TRANSFER.suiRecipientHint : TRANSFER.recipientHint;
  return (
    <Field id="recipient" label="Recipient address" hint={hint} error={error}>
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

type EndpointsProps = {
  form: TransferFormState;
  sourceChain: ChainId;
  destinationChain: ChainId;
  sourceSymbol: string;
  destinationSymbol: string;
  canReverse: boolean;
  onFlip: () => void;
};

function TransferEndpoints({
  form,
  sourceChain,
  destinationChain,
  sourceSymbol,
  destinationSymbol,
  canReverse,
  onFlip,
}: EndpointsProps) {
  return (
    <>
      <TransferEndpoint label="From" chainId={sourceChain} asset={sourceSymbol}>
        <AmountInput
          value={form.amount}
          error={form.amountError}
          onChange={form.setAmount}
          symbol={sourceSymbol}
        />
      </TransferEndpoint>
      <button
        type="button"
        aria-label="Switch transfer direction"
        className={cx(styles.arrow, canReverse && styles.flip)}
        disabled={!canReverse}
        onClick={onFlip}
      >
        <Icon name="arrowDown" size="sm" />
      </button>
      <TransferEndpoint label="To" chainId={destinationChain} asset={destinationSymbol}>
        <RecipientInput
          value={form.recipient}
          error={form.recipientError}
          onChange={form.setRecipient}
          destinationChain={destinationChain}
        />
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

type Execution = ReturnType<typeof useTransferExecution>;

type RunInput = {
  action: TransferAction;
  execution: Execution;
  route: RouteView | undefined;
  sender: string | undefined;
  form: TransferFormState;
};

function runAction({ action, execution, route, sender, form }: RunInput) {
  const { state } = execution;
  if (action.kind === "reset") execution.reset();
  if (action.kind === "sign" && state.step === "quoted") void execution.sign(state.quote);
  if (action.kind === "quote" && route && sender && form.amountBaseUnits) {
    void execution.requestQuote({ route, amount: form.amountBaseUnits, sender, recipient: form.recipient });
  }
}

const activeQuote = (state: ExecutionState) =>
  state.step === "quoted" || state.step === "signing" ? state.quote : undefined;

function useTransferController() {
  const execution = useTransferExecution();
  const { state: route, direction, canReverse, toggleDirection } = useTransferRoute(execution.reset);
  const sui = useWalletConnection();
  const evm = useAccount();
  const ready = route.status === "ready" ? route.route : undefined;
  const sourceChain: ChainId = direction === "sui-to-rh" ? "sui" : "robinhood";
  const destinationChain: ChainId = direction === "sui-to-rh" ? "robinhood" : "sui";
  const connected = direction === "sui-to-rh" ? sui.isConnected : evm.isConnected;
  const sender = direction === "sui-to-rh" ? sui.account?.address : evm.address;
  const source = ready?.source ?? TRANSFER.sourceAsset;
  const form = useTransferForm(source.decimals, destinationChain, execution.reset);
  const quote = activeQuote(execution.state);
  const expiry = useQuoteExpiry(quote?.expiresAt);
  const action = resolveAction({
    route,
    direction,
    connected,
    form,
    execution: execution.state,
    quoteExpired: expiry.expired,
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    runAction({ action, execution, route: ready, sender, form });
  };
  return {
    route, ready, sourceChain, destinationChain, source, form, quote, expiry,
    action, execution, canReverse, toggleDirection, submit,
  };
}

export function TransferForm() {
  const c = useTransferController();
  return (
    <Panel eyebrow="New transfer" title="Choose what to send">
      <form className={styles.form} onSubmit={c.submit} noValidate>
        <TransferEndpoints
          form={c.form}
          sourceChain={c.sourceChain}
          destinationChain={c.destinationChain}
          sourceSymbol={c.source.symbol}
          destinationSymbol={c.ready?.destination.symbol ?? c.source.symbol}
          canReverse={c.canReverse}
          onFlip={c.toggleDirection}
        />
        <TransferSummary
          amount={c.form.amountError ? "" : c.form.amount}
          source={c.source}
          destination={c.ready?.destination}
          quote={c.quote}
          remainingSeconds={c.expiry.remainingSeconds}
          expired={c.expiry.expired}
        />
        <Button type="submit" size="lg" block disabled={c.action.kind === "none"}>
          {c.action.label}
        </Button>
        <ExecutionNotice
          state={c.execution.state}
          unavailable={c.route.status === "unavailable"}
          quoteExpired={c.expiry.expired}
        />
      </form>
    </Panel>
  );
}
