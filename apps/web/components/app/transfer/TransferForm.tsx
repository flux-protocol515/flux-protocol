"use client";
import type { FormEvent } from "react";
import { useWalletConnection } from "@mysten/dapp-kit-react";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { TRANSFER } from "@/lib/content/app";
import { DEPLOYMENTS, fromBaseUnits, type ChainId, type RouteView } from "@flux/domain";
import { cx } from "@/lib/cx";
import { useNetwork } from "../NetworkProvider";
import { resolveAction, type TransferAction } from "./transfer-action";
import { TransferEndpoint } from "./TransferEndpoint";
import { SubmittedTransferStatus } from "./TransferStatusDialog";
import { TransferSummary } from "./TransferSummary";
import { UncertainTransferNotice } from "./UncertainTransferNotice";
import { useQuoteExpiry } from "./useQuoteExpiry";
import { useSourceBalance, type SourceBalanceState } from "./useSourceBalance";
import { useTransferExecution, type ExecutionState } from "./useTransferExecution";
import { useTransferForm, type TransferFormState } from "./useTransferForm";
import { useTransferRoute } from "./useTransferRoute";
import styles from "./TransferForm.module.css";

type InputProps = { value: string; error?: string; onChange: (value: string) => void };

const AMOUNT_PRESETS = [
  { label: "25%", percent: 25n },
  { label: "50%", percent: 50n },
  { label: "75%", percent: 75n },
  { label: "MAX", percent: 100n },
] as const;

function presetAmount(balance: bigint, percent: bigint, decimals: number): string {
  const part = percent === 100n ? balance : (balance * percent) / 100n;
  return fromBaseUnits(part.toString(), decimals);
}

function AmountInput({
  value,
  error,
  onChange,
  symbol,
  decimals,
  connected,
  balance,
}: InputProps & {
  symbol: string;
  decimals: number;
  connected: boolean;
  balance: SourceBalanceState;
}) {
  const hasBalance = connected && balance.balance !== null && balance.balance > 0n;
  const balanceText = !connected
    ? "Wallet not connected"
    : balance.loading
      ? "Loading…"
      : balance.formatted !== null
        ? `${balance.formatted} ${symbol}`
        : "—";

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
      <div className={styles.balanceRow}>
        <span className={styles.balanceText}>Balance: {balanceText}</span>
        <div className={styles.presets} role="group" aria-label="Percentage of balance">
          {AMOUNT_PRESETS.map((preset) => {
            const nextValue =
              hasBalance && balance.balance !== null
                ? presetAmount(balance.balance, preset.percent, decimals)
                : "";
            const active = Boolean(nextValue && value === nextValue);
            return (
              <button
                key={preset.label}
                type="button"
                className={cx(styles.presetBtn, active && styles.presetActive)}
                disabled={!hasBalance}
                onClick={() => nextValue && onChange(nextValue)}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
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

function EstimatedReceive({
  expectedOutput,
  symbol,
  decimals,
}: {
  expectedOutput?: string;
  symbol: string;
  decimals: number;
}) {
  const formatted = expectedOutput ? fromBaseUnits(expectedOutput, decimals) : "";
  return (
    <Field id="estimated-receive" label="You receive (estimated)">
      <TextInput
        id="estimated-receive"
        size="lg"
        readOnly
        tabIndex={-1}
        value={formatted}
        placeholder={TRANSFER.summaryPlaceholder}
        suffix={symbol}
        className={styles.readonlyControl}
      />
    </Field>
  );
}

type EndpointsProps = {
  form: TransferFormState;
  sourceChain: ChainId;
  destinationChain: ChainId;
  sourceSymbol: string;
  sourceDecimals: number;
  destinationSymbol: string;
  destinationDecimals: number;
  expectedOutput?: string;
  connected: boolean;
  balance: SourceBalanceState;
  canFlip: boolean;
  onFlip: () => void;
};

function TransferEndpoints({
  form,
  sourceChain,
  destinationChain,
  sourceSymbol,
  sourceDecimals,
  destinationSymbol,
  destinationDecimals,
  expectedOutput,
  connected,
  balance,
  canFlip,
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
          decimals={sourceDecimals}
          connected={connected}
          balance={balance}
        />
      </TransferEndpoint>
      <button
        type="button"
        aria-label="Switch transfer direction"
        className={cx(styles.arrow, canFlip && styles.flip)}
        disabled={!canFlip}
        onClick={onFlip}
      >
        <Icon name="swap" size="md" />
      </button>
      <TransferEndpoint label="To" chainId={destinationChain} asset={destinationSymbol}>
        <EstimatedReceive
          expectedOutput={expectedOutput}
          symbol={destinationSymbol}
          decimals={destinationDecimals}
        />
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
    return <SubmittedTransferStatus key={state.transactionId} transfer={state} />;
  if (state.step === "uncertain") return <UncertainTransferNotice {...state} />;
  if (state.step === "failed") return <Notice tone="danger" title={state.message} live />;
  if (state.step === "quoted" && quoteExpired)
    return <Notice tone="warning" title={TRANSFER.quoteExpired} live />;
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

function useSourceWallet(sourceChain: ChainId) {
  const sui = useWalletConnection();
  const evm = useAccount();
  return sourceChain === "sui"
    ? { connected: sui.isConnected, sender: sui.account?.address }
    : { connected: evm.isConnected, sender: evm.address };
}

function useTransferController() {
  const { network, sourceChain, setSourceChain } = useNetwork();
  const execution = useTransferExecution();
  const { state: route, activeRoute: ready, direction, canReverse, toggleDirection } = useTransferRoute();
  const destinationChain: ChainId = sourceChain === "sui" ? "robinhood" : "sui";
  const { connected, sender } = useSourceWallet(sourceChain);
  const source = ready?.source ?? TRANSFER.assets[sourceChain];
  const sourceTokenAddress =
    ready?.source.tokenAddress ??
    (sourceChain === "sui" ? DEPLOYMENTS[network].suiUsdcCoinType : DEPLOYMENTS[network].robinhood.usdg);
  const balance = useSourceBalance({
    network,
    sourceChain,
    sender,
    tokenAddress: sourceTokenAddress,
    decimals: source.decimals,
    refreshKey: execution.state.step === "submitted" ? execution.state.transactionId : undefined,
  });
  const form = useTransferForm(source.decimals, destinationChain, execution.discardQuote, balance.balance);
  const canFlip = canReverse && execution.state.step !== "quoting" && execution.state.step !== "signing";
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
    if (action.kind === "quote") setSourceChain(sourceChain);
    runAction({ action, execution, route: ready, sender, form });
  };
  return {
    route,
    ready,
    sourceChain,
    destinationChain,
    source,
    connected,
    balance,
    form,
    quote,
    expiry,
    action,
    execution,
    canFlip,
    toggleDirection,
    submit,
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
          sourceDecimals={c.source.decimals}
          destinationSymbol={c.ready?.destination.symbol ?? TRANSFER.assets[c.destinationChain].symbol}
          destinationDecimals={c.ready?.destination.decimals ?? TRANSFER.assets[c.destinationChain].decimals}
          expectedOutput={c.quote?.expectedOutput}
          connected={c.connected}
          balance={c.balance}
          canFlip={c.canFlip}
          onFlip={() => {
            c.form.setRecipient("");
            c.toggleDirection();
          }}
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
