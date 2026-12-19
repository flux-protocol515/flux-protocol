"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HoverScramble } from "@/components/ui/Scramble";
import { cx } from "@/lib/cx";
import type { NavItem } from "@/lib/content/navigation";

/** HUD menu tabs. Works for in-page anchors (landing) and routes (app). */
export function HudMenu({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();
  const routeMenu = items.every(({ href }) => href.startsWith("/"));
  const activeHref = items.reduce((current, { href }) => {
    const matches = pathname === href || (href.startsWith("/") && pathname.startsWith(`${href}/`));
    return matches && href.length > current.length ? href : current;
  }, "");
  return (
    <nav className={cx("menu", routeMenu && "menu--routes")} aria-label="Main">
      {items.map((item) => {
        const active = activeHref === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cx(active && "is-active")}
            aria-current={active ? "page" : undefined}
          >
            {routeMenu ? (
              item.label
            ) : (
              <>
                <i className="menu-dots dots-dark" aria-hidden />
                <span>
                  <HoverScramble text={item.label} />
                </span>
              </>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
