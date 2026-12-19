"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { DEPLOYMENTS, type StockView } from "@flux/domain";
import { Disclosure } from "@/components/ui/Disclosure";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconList } from "@/components/ui/IconList";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { StepList } from "@/components/ui/StepList";
import { STOCK_PARAM } from "@/lib/content/navigation";
import { STOCK_GUIDE, STOCKS } from "@/lib/content/stocks";
import { useNetwork } from "../NetworkProvider";
import guideStyles from "../transfer/TransferGuide.module.css";
import { StockChart } from "./StockChart";
import { StockHoldings } from "./StockHoldings";
import { StockMarkets } from "./StockMarkets";
import { StockPurchaseForm } from "./StockPurchaseForm";
import { useStocks } from "./useStocks";
import styles from "./StocksView.module.css";

function StockGuide() {
  return (
    <Disclosure title={STOCK_GUIDE.title}>
      <StepList steps={STOCK_GUIDE.steps} />
      <IconList items={STOCK_GUIDE.notes} icon="chevronRight" muted className={guideStyles.notes} />
    </Disclosure>
  );
}

/** Markets on top, then the chart of the chosen stock next to the form that buys it. */
function StockDesk({ stocks, first }: { stocks: StockView[]; first: StockView }) {
  const linked = useSearchParams().get(STOCK_PARAM)?.toUpperCase();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const selected =
    stocks.find(({ id, symbol }) => (selectedId ? id === selectedId : symbol.toUpperCase() === linked)) ??
    first;
  return (
    <>
      <StockMarkets stocks={stocks} selectedId={selected.id} locked={locked} onSelect={setSelectedId} />
      <div className={styles.desk}>
        <StockChart stock={selected} />
        <div className={styles.purchase}>
          <StockPurchaseForm key={selected.id} stock={selected} onLockedChange={setLocked} />
        </div>
        <StockHoldings stocks={stocks} />
      </div>
    </>
  );
}

function StockMain({ supported }: { supported: boolean }) {
  const { data: stocks, isError } = useStocks(supported);
  if (!supported) return <EmptyState title={STOCKS.networkTitle} description={STOCKS.networkDescription} />;
  if (!stocks && isError) return <Notice tone="danger" title={STOCKS.loadError} />;
  if (!stocks) return <Panel eyebrow={STOCKS.buy} title={STOCKS.loading} />;
  const [first] = stocks;
  if (!first) return <EmptyState title={STOCKS.emptyTitle} description={STOCKS.emptyDescription} />;
  return <StockDesk stocks={stocks} first={first} />;
}

/** Stock tokens only exist on networks that define their infrastructure. */
export function StocksView() {
  const { network } = useNetwork();
  return (
    <div className={styles.view}>
      <StockMain supported={DEPLOYMENTS[network].robinhood.stocks !== null} />
      <StockGuide />
    </div>
  );
}
