import type { StockMarket } from "@flux/domain";
import { STOCK_MARKET } from "@/lib/content/stocks";
import { changeTone, formatChange } from "@/lib/price";
import styles from "./PriceChange.module.css";

/** Change over 24 hours with its sign, or that trading is halted. */
export function PriceChange({ market }: { market: StockMarket }) {
  const { changePercent, isHalted } = market;
  if (isHalted) return <span className={styles.change}>{STOCK_MARKET.halted}</span>;
  if (changePercent === null) return null;
  return (
    <span className={styles.change} data-tone={changeTone(changePercent)}>
      {formatChange(changePercent)} <span className={styles.period}>{STOCK_MARKET.period}</span>
    </span>
  );
}
