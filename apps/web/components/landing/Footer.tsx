import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { TAGLINE } from "@/lib/content/brand";
import { FOOTER } from "@/lib/content/landing";
import { FOOTER_NAV, X_URL, type NavGroup } from "@/lib/content/navigation";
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
          <a href={X_URL} target="_blank" rel="noreferrer" aria-label="FLUX on X" className={styles.social}>
            <Icon name="x" size="sm" />
            <span>@FluxProt</span>
          </a>
        </div>
        {FOOTER_NAV.map((group) => (
          <LinkGroup key={group.title} group={group} />
        ))}
      </div>
      <p className={styles.copyright}>{FOOTER.copyright}</p>
    </footer>
  );
}
