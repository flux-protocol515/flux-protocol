"use client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MarketCardLink, MarketCardList } from "@/components/stocks/MarketCard";
import { api } from "@/lib/api";
import { STOCK_MARKET } from "@/lib/content/stocks";
import styles from "./HeroMarkets.module.css";

const SHOWN_COUNT = 10;
const REFRESH_MS = 60_000;

function Markets() {
  const { data: stocks } = useQuery({
    queryKey: ["stocks"],
    queryFn: api.listStocks,
    refetchInterval: REFRESH_MS,
  });
  const priced = stocks?.filter(({ market }) => market).slice(0, SHOWN_COUNT);
  // The landing page stays complete without this strip, so it only appears once there are prices.
  if (!priced?.length) return null;
  return (
    <section className={styles.markets} aria-labelledby="hero-markets">
      <h2 id="hero-markets" className={styles.title}>
        {STOCK_MARKET.title}
      </h2>
      <MarketCardList layout="row">
        {priced.map((stock) => (
          <li key={stock.id}>
            <MarketCardLink stock={stock} />
          </li>
        ))}
      </MarketCardList>
    </section>
  );
}

/** Live stock prices at the bottom of the hero. */
export function HeroMarkets() {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Markets />
    </QueryClientProvider>
  );
}
