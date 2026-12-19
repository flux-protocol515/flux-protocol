import { ChainLogo, chainIdByName } from "@/components/ui/ChainBadge";
import { Panel } from "@/components/ui/Panel";
import { Scramble } from "@/components/ui/Scramble";
import { SummaryList } from "@/components/ui/SummaryList";
import { ROUTE_PREVIEW } from "@/lib/content/landing";
import { LANDING_DATA, type RouteSide } from "@/lib/data";
import styles from "./RoutePreview.module.css";

function Side({ label, side, delay }: { label: string; side: RouteSide; delay: number }) {
  const chainId = chainIdByName(side.chain);
  return (
    <div className={styles.side}>
      <div>
        <span className={styles.sideLabel}>{label}</span>
        <span className={styles.chain}>
          {chainId && <ChainLogo chainId={chainId} size={20} />}
          {side.chain}
        </span>
      </div>
      <p className={styles.amount}>
        <Scramble text={side.amount} delay={delay} />
        <span className={styles.asset}>{side.asset}</span>
      </p>
    </div>
  );
}

/** Example quote card shown next to the hero. */
export function RoutePreview() {
  const { send, receive, details } = LANDING_DATA.routePreview;
  return (
    <Panel eyebrow={ROUTE_PREVIEW.eyebrow} title={ROUTE_PREVIEW.title}>
      <div className={styles.amounts}>
        <Side label={ROUTE_PREVIEW.send} side={send} delay={600} />
        <Side label={ROUTE_PREVIEW.receive} side={receive} delay={900} />
      </div>
      <SummaryList items={details} />
    </Panel>
  );
}
