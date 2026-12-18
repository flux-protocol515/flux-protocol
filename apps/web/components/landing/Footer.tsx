import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { TAGLINE } from "@/lib/content/brand";
import { FOOTER } from "@/lib/content/landing";
import { FOOTER_NAV, type NavGroup } from "@/lib/content/navigation";
import styles from "./Footer.module.css";

function LinkGroup({ group }: { group: NavGroup }) {
  return (
    <nav aria-label={group.title} className={styles.group}>
      <p className={styles.groupTitle}>{group.title}</p>
      {group.items.map((item) => (
        <Link key={item.href} href={item.href} className={styles.link}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Logo className={styles.logo} />
          <p className={styles.tagline}>{TAGLINE}</p>
        </div>
        {FOOTER_NAV.map((group) => (
          <LinkGroup key={group.title} group={group} />
        ))}
      </div>
      <p className={styles.copyright}>{FOOTER.copyright}</p>
    </footer>
  );
}
