import { SectionHeading } from "@/components/ui/SectionHeading";
import styles from "./PageHeader.module.css";

type PageHeaderProps = { eyebrow: string; title: string; description: string };

/** Page title block, same look as the landing section headings. */
export function PageHeader(props: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <SectionHeading as="h1" {...props} />
    </div>
  );
}
