"use client";
import { useEffect, useRef, useState } from "react";
import { STOCK_CHART } from "@/lib/content/stocks";
import styles from "./TradingViewChart.module.css";

const SCRIPT_URL = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
/** The widget runs on another site and cannot read our tokens, so these repeat --color-bg and --color-border. */
const THEME = { theme: "dark", backgroundColor: "#0a0a09", gridColor: "rgba(232, 232, 227, 0.08)" };
const OPTIONS = {
  ...THEME,
  autosize: true,
  interval: "60",
  timezone: "Etc/UTC",
  style: "1",
  locale: "en",
  allow_symbol_change: false,
  hide_side_toolbar: true,
  withdateranges: true,
  save_image: false,
};

/** True once the element has come close to the screen. */
function useNearScreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), {
      rootMargin: "200px",
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, near };
}

/** The script replaces itself with a chart, so every listing gets a fresh one. */
function mountWidget(frame: HTMLElement, listing: string) {
  const widget = document.createElement("div");
  widget.className = "tradingview-widget-container__widget";
  const script = document.createElement("script");
  script.src = SCRIPT_URL;
  script.async = true;
  script.textContent = JSON.stringify({ ...OPTIONS, symbol: listing });
  frame.replaceChildren(widget, script);
  return () => frame.replaceChildren();
}

/** Candlesticks of the stock on its exchange. The credit below is a condition of the free widget. */
export function TradingViewChart({ listing }: { listing: string }) {
  const { ref, near } = useNearScreen();
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => (near && frame.current ? mountWidget(frame.current, listing) : undefined), [near, listing]);
  return (
    <div ref={ref}>
      {/* The widget sets its own height to 100%, so the parent decides the size. */}
      <div className={styles.frame}>
        <div ref={frame} className="tradingview-widget-container" />
      </div>
      <p className={styles.credit}>{STOCK_CHART.credit(listing)}</p>
    </div>
  );
}
