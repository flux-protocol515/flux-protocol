import type { ReactNode } from "react";
import Link from "next/link";
import type { StockView } from "@flux/domain";
import { Sparkline } from "@/components/ui/Sparkline";
import { STOCK_MARKET } from "@/lib/content/stocks";
import { stockHref } from "@/lib/content/navigation";
import { cx } from "@/lib/cx";
import { changeTone, formatPrice } from "@/lib/price";
import { PriceChange } from "./PriceChange";
import { StockLogo } from "./StockLogo";
import styles from "./MarketCard.module.css";

function CardContent({ stock }: { stock: StockView }) {
  const { market } = stock;
  return (
    <>
      <span className={styles.head}>
        <StockLogo stock={stock} />
        <span className={styles.names}>
          <span className={styles.symbol}>{stock.symbol}</span>
          <span className={styles.name}>{stock.name}</span>
        </span>
      </span>
      <span className={styles.trend} data-tone={changeTone(market?.changePercent ?? null)}>
        <Sparkline points={market?.trend ?? []} />
      </span>
      <span className={styles.figures}>
        <span className={styles.price}>{market ? formatPrice(market.price) : STOCK_MARKET.noPrice}</span>
        {market && <PriceChange market={market} />}
      </span>
    </>
  );
}

type MarketCardProps = { stock: StockView; selected: boolean; disabled: boolean; onSelect: () => void };

/** Picks the stock shown in the chart and the purchase form. */
export function MarketCard({ stock, selected, disabled, onSelect }: MarketCardProps) {
  return (
    <button
      type="button"
      className={cx(styles.card, selected && styles.selected)}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
    >
      <CardContent stock={stock} />
    </button>
  );
}

/** Same card as a link that opens the stock in the app. */
export function MarketCardLink({ stock }: { stock: StockView }) {
  return (
    <Link className={styles.card} href={stockHref(stock.symbol)}>
      <CardContent stock={stock} />
    </Link>
  );
}

/** One row that scrolls sideways, or a grid with every card in view. */
export function MarketCardList({ layout, children }: { layout: "row" | "grid"; children: ReactNode }) {
  return <ul className={cx(styles.list, styles[layout])}>{children}</ul>;
}
