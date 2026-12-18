import type { ReactNode } from "react";
import { ExperienceShell } from "@/components/experience/ExperienceShell";
import { APP_NAV } from "@/lib/content/navigation";
import { NetworkBadge } from "./NetworkBadge";
import { WalletButton } from "./WalletButton";
import { WalletProvider } from "./wallet/WalletProvider";
import styles from "./AppShell.module.css";

function AppActions() {
  return (
    <>
      <span className="hud-network">
        <NetworkBadge />
      </span>
      <WalletButton />
    </>
  );
}

/** App layout: the same HUD and background as the landing page, with the page content inside the frame. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <WalletProvider>
      <ExperienceShell nav={APP_NAV} homeHref="/" action={<AppActions />}>
        <main className={styles.content}>{children}</main>
      </ExperienceShell>
    </WalletProvider>
  );
}
