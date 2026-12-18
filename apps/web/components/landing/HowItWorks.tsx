import { Panel } from "@/components/ui/Panel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StepList } from "@/components/ui/StepList";
import { HOW_IT_WORKS } from "@/lib/content/landing";
import { Section } from "./Section";

export function HowItWorks() {
  return (
    <Section id="how-it-works">
      <SectionHeading
        eyebrow={HOW_IT_WORKS.eyebrow}
        title={HOW_IT_WORKS.title}
        description={HOW_IT_WORKS.description}
      />
      <Panel>
        <StepList steps={HOW_IT_WORKS.steps} direction="horizontal" />
      </Panel>
    </Section>
  );
}
