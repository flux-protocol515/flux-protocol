import { Icon } from "@/components/ui/Icon";
import { Panel } from "@/components/ui/Panel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FAQ } from "@/lib/content/landing";
import { LANDING_DATA } from "@/lib/data";
import { Section } from "./Section";
import styles from "./Faq.module.css";

export function Faq() {
  return (
    <Section id="faq">
      <SectionHeading eyebrow={FAQ.eyebrow} title={FAQ.title} description={FAQ.description} />
      <Panel>
        <div className={styles.list}>
          {LANDING_DATA.faq.map((item) => (
            <details key={item.question} className={styles.item}>
              <summary className={styles.question}>
                {item.question}
                <Icon name="plus" size="sm" className={styles.open} />
                <Icon name="minus" size="sm" className={styles.close} />
              </summary>
              <p className={styles.answer}>{item.answer}</p>
            </details>
          ))}
        </div>
      </Panel>
    </Section>
  );
}
