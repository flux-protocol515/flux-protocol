"use client";
import dynamic from "next/dynamic";
import { useCallback, useState, type ReactNode } from "react";
import { useScrolledPast } from "@/hooks/useScrolledPast";
import { cx } from "@/lib/cx";
import type { NavItem } from "@/lib/content/navigation";
import { Cursor } from "./Cursor";
import { Hud } from "./hud/Hud";
import { Preloader } from "./Preloader";

const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });
const DIM_AFTER_VIEWPORTS = 0.4;

type ExperienceShellProps = {
  children: ReactNode;
  nav: readonly NavItem[];
  homeHref: string;
  /** Top-right HUD content (launch button, wallet, network). */
  action: ReactNode;
  /** Landing only: plays the preloader and keeps the scene bright until the user scrolls. */
  intro?: boolean;
};

/** Shared immersive layer: 3D scene, HUD, cursor and screen effects around the page content. */
export function ExperienceShell({ children, nav, homeHref, action, intro = false }: ExperienceShellProps) {
  const [ready, setReady] = useState(!intro);
  const scrolled = useScrolledPast(DIM_AFTER_VIEWPORTS);
  const onLoaded = useCallback(() => setReady(true), []);

  return (
    <div className="xp">
      <Scene />
      <div className={cx("scene-shade", (scrolled || !intro) && "is-dim")} />
      <div className="vignette" />
      <div className={cx("xp-content", ready && "is-in")}>{children}</div>
      <Hud visible={ready} nav={nav} homeHref={homeHref} action={action} />
      <div className="scanlines" />
      <div className="noise" />
      {intro && <Preloader done={ready} onDone={onLoaded} />}
      <Cursor />
    </div>
  );
}
