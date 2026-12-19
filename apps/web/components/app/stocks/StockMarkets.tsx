"use client";
import { useState } from "react";
import type { StockView } from "@flux/domain";
import { MarketCard, MarketCardList } from "@/components/stocks/MarketCard";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/Field";
import { STOCKS } from "@/lib/content/stocks";
import styles from "./StockMarkets.module.css";

const COLLAPSED_COUNT = 10;

type StockMarketsProps = {
  stocks: StockView[];
  selectedId: string;
  /** While a quote or signature is in progress, switching would throw it away. */
  locked: boolean;
  onSelect: (id: string) => void;
};

const matches = (stock: StockView, search: string) =>
  stock.symbol.toLowerCase().includes(search) || stock.name.toLowerCase().includes(search);

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className={styles.search}>
      <TextInput
        id="stock-search"
        type="search"
        autoComplete="off"
        aria-label={STOCKS.searchLabel}
        placeholder={STOCKS.searchLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

/** Featured stocks come first, as ordered by the API. Searching always covers the whole list. */
export function StockMarkets({ stocks, selectedId, locked, onSelect }: StockMarketsProps) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);
  const term = search.trim().toLowerCase();
  const open = expanded || Boolean(term);
  const shown = open ? stocks.filter((stock) => matches(stock, term)) : stocks.slice(0, COLLAPSED_COUNT);
  return (
    <section className={styles.markets} aria-label={STOCKS.listTitle}>
      <div className={styles.bar}>
        <SearchField value={search} onChange={setSearch} />
        {stocks.length > COLLAPSED_COUNT && !term && (
          <Button variant="secondary" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? STOCKS.showLess : STOCKS.showAll(stocks.length)}
          </Button>
        )}
      </div>
      {shown.length === 0 && (
        <p className={styles.noMatch} role="status">
          {STOCKS.noMatch}
        </p>
      )}
      <MarketCardList layout={open ? "grid" : "row"}>
        {shown.map((stock) => {
          const card = { stock, selected: stock.id === selectedId, disabled: locked };
          return (
            <li key={stock.id}>
              <MarketCard {...card} onSelect={() => onSelect(stock.id)} />
            </li>
          );
        })}
      </MarketCardList>
    </section>
  );
}
