import { IconList } from "@/components/ui/IconList";
import { Panel } from "@/components/ui/Panel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SECURITY } from "@/lib/content/landing";
import { Section } from "./Section";
import styles from "./Security.module.css";

export function Security() {
  return (
    <Section id="security">
      <div className={styles.layout}>
        <div className={styles.copy}>
          <SectionHeading
            eyebrow={SECURITY.eyebrow}
            title={SECURITY.title}
            description={SECURITY.description}
          />
          <IconList items={SECURITY.guarantees} icon="check" />
        </div>
        <Panel eyebrow="Our commitment" title={SECURITY.never.title}>
          <IconList items={SECURITY.never.items} icon="close" />
        </Panel>
      </div>
    </Section>
  );
}
