"use client";
import { DEPLOYMENTS, type StockView } from "@flux/domain";
import { erc20Abi, type Address } from "viem";
import { useAccount, useReadContracts } from "wagmi";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { STOCK_HOLDINGS } from "@/lib/content/stocks";
import { toShares } from "@/lib/shares";
import { useNetwork } from "../NetworkProvider";
import { StockLogo } from "@/components/stocks/StockLogo";
import styles from "./StockHoldings.module.css";

const REFRESH_MS = 30_000;

function useHoldings(stocks: StockView[], owner: Address | undefined) {
  const { network } = useNetwork();
  const { chainId } = DEPLOYMENTS[network].robinhood;
  const { data, isLoading } = useReadContracts({
    contracts: stocks.map((stock) => ({
      chainId,
      address: stock.tokenAddress as Address,
      abi: erc20Abi,
      functionName: "balanceOf" as const,
      args: [owner as Address] as const,
    })),
    query: { enabled: Boolean(owner) && stocks.length > 0, refetchInterval: REFRESH_MS },
  });
  const held = stocks.flatMap((stock, index) => {
    const balance = data?.[index]?.result;
    return balance ? [{ stock, balance }] : [];
  });
  const failed = !isLoading && Boolean(owner) && !data?.some(({ status }) => status === "success");
  return { held, isLoading, failed };
}

function HoldingsBody({ stocks }: { stocks: StockView[] }) {
  const { address } = useAccount();
  const { held, isLoading, failed } = useHoldings(stocks, address);
  if (!address) return <p className={styles.text}>{STOCK_HOLDINGS.connect}</p>;
  if (isLoading) return null;
  if (failed) return <Notice tone="warning" title={STOCK_HOLDINGS.error} />;
  if (held.length === 0) return <p className={styles.text}>{STOCK_HOLDINGS.empty}</p>;
  return (
    <ul className={styles.list}>
      {held.map(({ stock, balance }) => (
        <li key={stock.id} className={styles.row}>
          <StockLogo stock={stock} />
          <span className={styles.name}>{stock.name}</span>
          <span className={styles.amount}>
            {toShares(balance.toString(), stock)} {stock.symbol}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Balances read from the chain, shown in shares. */
export function StockHoldings({ stocks }: { stocks: StockView[] }) {
  return (
    <Panel eyebrow="Wallet" title={STOCK_HOLDINGS.title}>
      <HoldingsBody stocks={stocks} />
    </Panel>
  );
}
