import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Panel } from "@/components/ui/Panel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FINAL_CTA } from "@/lib/content/landing";
import { APP_HOME } from "@/lib/content/navigation";
import { Section } from "./Section";
import styles from "./FinalCta.module.css";

export function FinalCta() {
  return (
    <Section>
      <Panel>
        <div className={styles.cta}>
          <SectionHeading
            eyebrow={FINAL_CTA.eyebrow}
            title={FINAL_CTA.title}
            description={FINAL_CTA.description}
            align="center"
          />
          <ButtonLink href={APP_HOME} size="lg" notched>
            {FINAL_CTA.action}
            <Icon name="arrowRight" size="sm" />
          </ButtonLink>
        </div>
      </Panel>
    </Section>
  );
}
