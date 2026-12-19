import { FaqList } from "@/components/ui/FaqList";
import { Panel } from "@/components/ui/Panel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FAQ } from "@/lib/content/landing";
import { LANDING_DATA } from "@/lib/data";
import { Section } from "./Section";

export function Faq() {
  return (
    <Section id="faq">
      <SectionHeading eyebrow={FAQ.eyebrow} title={FAQ.title} description={FAQ.description} />
      <Panel>
        <FaqList items={LANDING_DATA.faq} />
      </Panel>
    </Section>
  );
}
