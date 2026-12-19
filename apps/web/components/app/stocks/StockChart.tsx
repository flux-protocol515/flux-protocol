import type { StockView } from "@flux/domain";
import { PriceChange } from "@/components/stocks/PriceChange";
import { StockLogo } from "@/components/stocks/StockLogo";
import { Panel } from "@/components/ui/Panel";
import { STOCK_CHART } from "@/lib/content/stocks";
import { formatPrice } from "@/lib/price";
import { TradingViewChart } from "./TradingViewChart";
import styles from "./StockChart.module.css";

/** The latest price in the header alongside the stock identity, with the exchange chart below. */
export function StockChart({ stock }: { stock: StockView }) {
  const { market, listing } = stock;
  return (
    <Panel>
      <header className={styles.header}>
        <div className={styles.identity}>
          <StockLogo stock={stock} />
          <div className={styles.titles}>
            <span className={styles.eyebrow}>{STOCK_CHART.eyebrow}</span>
            <h2 className={styles.title}>{stock.symbol}</h2>
            <p className={styles.meta}>
              {stock.name}
              {listing ? ` · ${listing}` : ""}
            </p>
          </div>
        </div>
        {market && (
          <div className={styles.priceBox}>
            <span className={styles.label}>{STOCK_CHART.price}</span>
            <p className={styles.price}>
              {formatPrice(market.price)} <PriceChange market={market} />
            </p>
          </div>
        )}
      </header>
      {listing ? <TradingViewChart listing={listing} /> : <p className={styles.note}>{STOCK_CHART.empty}</p>}
      {listing && <p className={styles.note}>{STOCK_CHART.note}</p>}
    </Panel>
  );
}
