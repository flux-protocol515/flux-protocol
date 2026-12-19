"use client";
import { Field, TextInput } from "@/components/ui/Field";
import { TRANSFER } from "@/lib/content/app";
import { cx } from "@/lib/cx";
import { fromBaseUnits, type ChainId } from "@flux/domain";
import type { SourceBalanceState } from "./useSourceBalance";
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

type AmountInputProps = InputProps & {
  symbol: string;
  decimals: number;
  connected: boolean;
  balance: SourceBalanceState;
};

function balanceLabel({ connected, balance, symbol }: AmountInputProps): string {
  if (!connected) return "Wallet not connected";
  if (balance.loading) return "Loading…";
  return balance.formatted !== null ? `${balance.formatted} ${symbol}` : "—";
}

/** Fills the amount with a share of the balance. Disabled until there is a balance to share. */
function BalancePresets({ value, onChange, connected, balance, decimals }: AmountInputProps) {
  const available = connected && balance.balance ? balance.balance : null;
  return (
    <div className={styles.presets} role="group" aria-label="Percentage of balance">
      {AMOUNT_PRESETS.map((preset) => {
        const next = available === null ? "" : presetAmount(available, preset.percent, decimals);
        return (
          <button
            key={preset.label}
            type="button"
            className={cx(styles.presetBtn, next !== "" && value === next && styles.presetActive)}
            disabled={available === null}
            onClick={() => next && onChange(next)}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}

export function AmountInput(props: AmountInputProps) {
  const { value, error, onChange, symbol } = props;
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
        <span className={styles.balanceText}>Balance: {balanceLabel(props)}</span>
        <BalancePresets {...props} />
      </div>
    </Field>
  );
}

export function EstimatedReceive({ formatted, symbol }: { formatted: string; symbol: string }) {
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

/** The recipient on the destination chain. `hint` replaces the text about plain transfers. */
export function RecipientInput({
  value,
  error,
  onChange,
  destinationChain,
  hint = destinationChain === "sui" ? TRANSFER.suiRecipientHint : TRANSFER.recipientHint,
}: InputProps & { destinationChain: ChainId; hint?: string }) {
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
