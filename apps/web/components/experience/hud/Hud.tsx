import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { NavItem } from "@/lib/content/navigation";
import { HudFrame } from "./HudFrame";
import { HudLogo } from "./HudLogo";
import { HudMenu } from "./HudMenu";
import { HudRulers } from "./HudRulers";
import { HudSideLabels } from "./HudSideLabels";

type HudProps = { visible: boolean; nav: readonly NavItem[]; homeHref: string; action: ReactNode };

/** Fixed overlay around the page: frame, logo, menu, actions and status readouts. */
export function Hud({ visible, nav, homeHref, action }: HudProps) {
  return (
    <div className={cx("hud", visible && "is-in")}>
      <HudFrame />
      <HudLogo href={homeHref} />
      <HudMenu items={nav} />
      <div className="hud-actions">{action}</div>
      <HudSideLabels />
      <HudRulers />
    </div>
  );
}
