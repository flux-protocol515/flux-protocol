import { Badge } from "@/components/ui/Badge";
import { ChainLogo, chainIdByName } from "@/components/ui/ChainBadge";
import { Panel } from "@/components/ui/Panel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SummaryList } from "@/components/ui/SummaryList";
import { NETWORKS } from "@/lib/content/landing";
import { LANDING_DATA, type Network } from "@/lib/data";
import { CardGrid } from "./CardGrid";
import { Section } from "./Section";
import styles from "./Networks.module.css";

function NetworkCard({ network }: { network: Network }) {
  const chainId = chainIdByName(network.name);
  return (
    <Panel
      eyebrow={network.role}
      title={network.name}
      description={network.description}
      actions={chainId ? <ChainLogo chainId={chainId} size={36} /> : undefined}
    >
      <SummaryList items={network.details} />
      <div className={styles.assets}>
        {network.assets.map((asset) => (
          <Badge key={asset}>{asset}</Badge>
        ))}
      </div>
    </Panel>
  );
}

export function Networks() {
  return (
    <Section id="networks">
      <SectionHeading eyebrow={NETWORKS.eyebrow} title={NETWORKS.title} description={NETWORKS.description} />
      <CardGrid>
        {LANDING_DATA.networks.map((network) => (
          <NetworkCard key={network.name} network={network} />
        ))}
      </CardGrid>
    </Section>
  );
}
