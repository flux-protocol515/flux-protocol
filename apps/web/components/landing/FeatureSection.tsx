import { SectionHeading } from "@/components/ui/SectionHeading";
import { CardGrid } from "./CardGrid";
import { FeatureCard, type Feature } from "./FeatureCard";
import { Section } from "./Section";

type FeatureSectionProps = {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  items: readonly Feature[];
};

/** Section heading followed by a grid of icon cards. */
export function FeatureSection({ id, eyebrow, title, description, items }: FeatureSectionProps) {
  return (
    <Section id={id}>
      <SectionHeading eyebrow={eyebrow} title={title} description={description} />
      <CardGrid>
        {items.map((item) => (
          <FeatureCard key={item.title} {...item} />
        ))}
      </CardGrid>
    </Section>
  );
}
