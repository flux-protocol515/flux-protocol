import { IconList } from "@/components/ui/IconList";
import { Panel } from "@/components/ui/Panel";
import { StepList } from "@/components/ui/StepList";
import { TRANSFER_GUIDE } from "@/lib/content/app";
import styles from "./TransferGuide.module.css";

/** Explains the full journey before the user commits to anything. */
export function TransferGuide() {
  return (
    <Panel eyebrow="Guide" title={TRANSFER_GUIDE.title}>
      <StepList steps={TRANSFER_GUIDE.steps} current={0} />
      <IconList items={TRANSFER_GUIDE.notes} icon="chevronRight" muted className={styles.notes} />
    </Panel>
  );
}
