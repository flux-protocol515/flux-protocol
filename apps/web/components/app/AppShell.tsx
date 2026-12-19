"use client";
import type { ReactNode } from "react";
import { ExperienceShell } from "@/components/experience/ExperienceShell";
import { APP_NAV } from "@/lib/content/navigation";
import { NetworkProvider, useNetwork } from "./NetworkProvider";
import { NetworkSwitch } from "./NetworkSwitch";
import { UnifiedWalletButton } from "./UnifiedWalletButton";
import { EvmWalletProvider } from "./wallet/EvmWalletProvider";
import { WalletProvider } from "./wallet/WalletProvider";
import styles from "./AppShell.module.css";

function AppActions() {
  return (
    <>
      <span className="hud-network">
        <NetworkSwitch />
      </span>
      <UnifiedWalletButton />
    </>
  );
}

function AppFrame({ children }: { children: ReactNode }) {
  const { network } = useNetwork();
  return (
    <ExperienceShell nav={APP_NAV} homeHref="/" action={<AppActions />}>
      <main key={network} className={styles.content}>
        {children}
      </main>
    </ExperienceShell>
  );
}

/** App layout: the same HUD and background as the landing page, with the page content inside the frame. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <NetworkProvider>
      <WalletProvider>
        <EvmWalletProvider>
          <AppFrame>{children}</AppFrame>
        </EvmWalletProvider>
      </WalletProvider>
    </NetworkProvider>
  );
}
