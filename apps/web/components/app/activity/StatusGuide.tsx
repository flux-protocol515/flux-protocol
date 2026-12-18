import { Badge } from "@/components/ui/Badge";
import { Panel } from "@/components/ui/Panel";
import { ACTIVITY } from "@/lib/content/app";
import { STATUS_GUIDE, TRANSFER_STATUS_VIEW } from "@/lib/transfer-status";
import styles from "./StatusGuide.module.css";

/** Plain-language meaning of the statuses a transfer can show. */
export function StatusGuide() {
  return (
    <Panel eyebrow="Help" title={ACTIVITY.guideTitle}>
      <dl className={styles.list}>
        {STATUS_GUIDE.map(({ status, meaning }) => {
          const view = TRANSFER_STATUS_VIEW[status];
          return (
            <div key={status} className={styles.row}>
              <dt>
                <Badge tone={view.tone}>{view.label}</Badge>
              </dt>
              <dd>{meaning}</dd>
            </div>
          );
        })}
      </dl>
    </Panel>
  );
}
