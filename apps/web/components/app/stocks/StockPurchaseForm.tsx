"use client";
import { useEffect, useState } from "react";
import { useWalletConnection } from "@mysten/dapp-kit-react";
import { useAccount } from "wagmi";
import { fromBaseUnits, type StockView } from "@flux/domain";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { cx } from "@/lib/cx";
import { STOCKS } from "@/lib/content/stocks";
import { ExecutionNotice } from "../transfer/ExecutionNotice";
import { TransferEndpoint } from "../transfer/TransferEndpoint";
import transferStyles from "../transfer/TransferForm.module.css";
import { AmountInput, EstimatedReceive, RecipientInput } from "../transfer/TransferInputs";
import { StockLogo } from "@/components/stocks/StockLogo";
import { toShares } from "@/lib/shares";
import { StockSellSummary } from "./StockSellSummary";
import { StockSummary } from "./StockSummary";
import { useStockPurchase } from "./useStockPurchase";
import { useStockSell } from "./useStockSell";
import styles from "./StockPurchaseForm.module.css";

const USDC_DECIMALS = 6;

type Purchase = ReturnType<typeof useStockPurchase>;

function PaymentFields({ stock, purchase }: { stock: StockView; purchase: Purchase }) {
  const { form, aboveLimit, connected, balance } = purchase;
  const limit = stock.maxOrder && `${fromBaseUnits(stock.maxOrder, USDC_DECIMALS)} USDC`;
  return (
    <TransferEndpoint label="From" chainId="sui" asset="USDC">
      <AmountInput
        value={form.amount}
        error={form.amountError ?? (aboveLimit ? STOCKS.aboveLimit : undefined)}
        onChange={form.setAmount}
        symbol="USDC"
        decimals={USDC_DECIMALS}
        connected={connected}
        balance={balance}
      />
      {limit && (
        <p className={styles.limit}>
          {STOCKS.perOrderLimit}: {limit}
        </p>
      )}
    </TransferEndpoint>
  );
}

function RecipientFields({
  stock,
  form,
  estimatedReceive,
}: {
  stock: StockView;
  form: Purchase["form"];
  estimatedReceive: string;
}) {
  const { address } = useAccount();
  return (
    <TransferEndpoint label="To" chainId="robinhood" asset={stock.symbol}>
      <EstimatedReceive formatted={estimatedReceive} symbol={stock.symbol} />
      <RecipientInput
        value={form.recipient}
        error={form.recipientError}
        onChange={form.setRecipient}
        destinationChain="robinhood"
        hint={STOCKS.recipientHint}
      />
      {address && form.recipient !== address && (
        <Button variant="secondary" onClick={() => form.setRecipient(address)}>
          {STOCKS.useWallet}
        </Button>
      )}
    </TransferEndpoint>
  );
}

type StockPurchaseFormProps = { stock: StockView; onLockedChange: (locked: boolean) => void };

function BuyForm({ stock, onLockedChange }: StockPurchaseFormProps) {
  const purchase = useStockPurchase(stock);
  const { form, state, action, expiry, quote } = purchase;
  const locked = state.step === "quoting" || state.step === "signing";
  useEffect(() => onLockedChange(locked), [locked, onLockedChange]);
  return (
    <form className={transferStyles.form} onSubmit={purchase.submit} noValidate>
      {!stock.maxOrder && (
        <Notice tone="warning" title={STOCKS.pausedTitle}>
          {STOCKS.pausedBody}
        </Notice>
      )}
      <PaymentFields stock={stock} purchase={purchase} />
      <RecipientFields
        stock={stock}
        form={form}
        estimatedReceive={quote?.expectedOutput ? toShares(quote.expectedOutput, stock) : ""}
      />
      <StockSummary
        stock={stock}
        amount={form.amountError ? "" : form.amount}
        quote={quote}
        expiry={expiry}
      />
      {quote && <Notice tone="info" title={STOCKS.fallbackNote} />}
      <Button type="submit" size="lg" block disabled={action.kind === "none"}>
        {action.label}
      </Button>
      <ExecutionNotice state={state} unavailable={false} quoteExpired={expiry.expired} />
    </form>
  );
}

function SellForm({ stock, onLockedChange }: StockPurchaseFormProps) {
  const sell = useStockSell(stock);
  const { account: suiAccount } = useWalletConnection();
  const { form, state, action, expiry, quote, connected, balance } = sell;
  const locked = state.step === "quoting" || state.step === "signing";
  useEffect(() => onLockedChange(locked), [locked, onLockedChange]);
  return (
    <form className={transferStyles.form} onSubmit={sell.submit} noValidate>
      {!stock.maxOrder && (
        <Notice tone="warning" title={STOCKS.pausedTitle}>
          {STOCKS.pausedBody}
        </Notice>
      )}
      <TransferEndpoint label="From" chainId="robinhood" asset={stock.symbol}>
        <AmountInput
          value={form.amount}
          error={form.amountError}
          onChange={form.setAmount}
          symbol={stock.symbol}
          decimals={stock.decimals}
          connected={connected}
          balance={balance}
        />
      </TransferEndpoint>
      <TransferEndpoint label="To" chainId="sui" asset="USDC">
        <EstimatedReceive
          formatted={quote?.expectedOutput ? fromBaseUnits(quote.expectedOutput, USDC_DECIMALS) : ""}
          symbol="USDC"
        />
        <RecipientInput
          value={form.recipient}
          error={form.recipientError}
          onChange={form.setRecipient}
          destinationChain="sui"
          hint={STOCKS.sellHint}
        />
        {suiAccount?.address && form.recipient !== suiAccount.address && (
          <Button variant="secondary" onClick={() => form.setRecipient(suiAccount.address)}>
            {STOCKS.useWallet}
          </Button>
        )}
      </TransferEndpoint>
      <StockSellSummary
        stock={stock}
        amount={form.amountError ? "" : form.amount}
        quote={quote}
        expiry={expiry}
      />
      {quote && <Notice tone="info" title={STOCKS.sellNote} />}
      <Button type="submit" size="lg" block disabled={action.kind === "none"}>
        {action.label}
      </Button>
      <ExecutionNotice state={state} unavailable={false} quoteExpired={expiry.expired} />
    </form>
  );
}

/** Buys or sells one stock. Remount with a `key` per stock so no quote outlives its stock. */
export function StockPurchaseForm({ stock, onLockedChange }: StockPurchaseFormProps) {
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  return (
    <Panel
      eyebrow={mode === "buy" ? STOCKS.buy : STOCKS.sell}
      title={stock.symbol}
      description={stock.name}
      actions={
        <div className={styles.headerActions}>
          <div className={styles.modeTabs} role="tablist" aria-label="Trade mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "buy"}
              className={cx(styles.modeTab, mode === "buy" && styles.modeActive)}
              onClick={() => setMode("buy")}
            >
              {STOCKS.buy}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "sell"}
              className={cx(styles.modeTab, mode === "sell" && styles.modeActive)}
              onClick={() => setMode("sell")}
            >
              {STOCKS.sell}
            </button>
          </div>
          <StockLogo stock={stock} />
        </div>
      }
    >
      {mode === "buy" ? (
        <BuyForm stock={stock} onLockedChange={onLockedChange} />
      ) : (
        <SellForm stock={stock} onLockedChange={onLockedChange} />
      )}
    </Panel>
  );
}
