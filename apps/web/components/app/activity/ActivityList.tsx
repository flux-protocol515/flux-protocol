"use client";
import Link from "next/link";
import { useWalletConnection } from "@mysten/dapp-kit-react";
import { useAccount } from "wagmi";
import type { TransactionView } from "@flux/domain";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { ACTIVITY } from "@/lib/content/app";
import { ACTIVITY_HREF, APP_HOME } from "@/lib/content/navigation";
import { shortAddress } from "@/lib/sui";
import { isStockPurchase, isStockSale, statusView, transactionKind } from "@/lib/purchase-status";
import { useNetwork } from "../NetworkProvider";
import { StockLogo } from "@/components/stocks/StockLogo";
import { useStock } from "../stocks/useStocks";
import { useActivity } from "./useActivity";
import styles from "./ActivityList.module.css";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function ActivityRow({ transaction }: { transaction: TransactionView }) {
  const { network } = useNetwork();
  const isPurchase = isStockPurchase(transaction, network);
  const isSale = isStockSale(transaction, network);
  const stockAddress = isPurchase ? transaction.destinationAsset : isSale ? (transaction.sourceAsset ?? null) : null;
  const stock = useStock(stockAddress);
  const kind = transactionKind(transaction, network);
  const view = statusView(transaction, network);
  return (
    <li>
      <Link className={styles.row} href={`${ACTIVITY_HREF}/${transaction.id}`}>
        {stock && <StockLogo stock={stock} />}
        <div className={styles.main}>
          <div className={styles.titleLine}>
            <Badge tone={kind.tone} dot={false}>
              {kind.label}
            </Badge>
            <span className={styles.recipient}>
              {stock ? `${stock.symbol} to ` : "To "}
              {shortAddress(transaction.recipient)}
            </span>
          </div>
          <time className={styles.time} dateTime={transaction.createdAt}>
            {dateFormat.format(new Date(transaction.createdAt))}
          </time>
        </div>
        <Badge tone={view.tone}>{view.label}</Badge>
      </Link>
    </li>
  );
}

function ActivityBody({ senders }: { senders: readonly string[] }) {
  const activity = useActivity(senders);
  if (activity.status === "disconnected")
    return <EmptyState title={ACTIVITY.connectTitle} description={ACTIVITY.connectDescription} />;
  if (activity.status === "failed") return <Notice tone="danger" title={ACTIVITY.loadError} />;
  if (activity.status === "loading") return null;
  if (activity.transactions.length === 0)
    return (
      <EmptyState
        title={ACTIVITY.emptyTitle}
        description={ACTIVITY.emptyDescription}
        action={
          <ButtonLink href={APP_HOME} variant="secondary">
            {ACTIVITY.emptyAction}
          </ButtonLink>
        }
      />
    );
  return (
    <ul className={styles.list}>
      {activity.transactions.map((transaction) => (
        <ActivityRow key={transaction.id} transaction={transaction} />
      ))}
    </ul>
  );
}

/** Transfer history across connected Sui and EVM wallets with live status. */
export function ActivityList() {
  const sui = useWalletConnection();
  const evm = useAccount();
  const senders = [sui.account?.address, evm.address].filter((addr): addr is string => Boolean(addr));
  return (
    <Panel eyebrow="History" title="Your transfers">
      <ActivityBody key={senders.join(",")} senders={senders} />
    </Panel>
  );
}
