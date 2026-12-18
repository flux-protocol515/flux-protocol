import type { ReactNode } from "react";
import { ExperienceShell } from "@/components/experience/ExperienceShell";
import { HudLaunch } from "@/components/experience/hud/HudLaunch";
import { LANDING_NAV } from "@/lib/content/navigation";
import "@/styles/experience.css";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <ExperienceShell nav={LANDING_NAV} homeHref="#top" action={<HudLaunch />} intro>
      {children}
    </ExperienceShell>
  );
}
