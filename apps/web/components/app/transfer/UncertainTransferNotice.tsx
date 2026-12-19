import Link from "next/link";
import type { ChainId } from "@flux/domain";
import { Notice } from "@/components/ui/Notice";
import { TRANSFER } from "@/lib/content/app";
import { ACTIVITY_HREF } from "@/lib/content/navigation";
import { TransactionHashLink } from "../TransactionHashLink";
import styles from "./UncertainTransferNotice.module.css";

type UncertainTransferNoticeProps = { sourceChain: ChainId; sourceTxHash?: string };

/** Shown when a transaction may have gone out without a confirmation, so nobody sends it twice. */
export function UncertainTransferNotice({ sourceChain, sourceTxHash }: UncertainTransferNoticeProps) {
  return (
    <Notice tone="warning" title={TRANSFER.uncertain.title} live>
      <p>{TRANSFER.uncertain.body}</p>
      <p className={styles.links}>
        <Link href={ACTIVITY_HREF}>{TRANSFER.uncertain.activity}</Link>
        {sourceTxHash && <TransactionHashLink chain={sourceChain} hash={sourceTxHash} />}
      </p>
    </Notice>
  );
}
