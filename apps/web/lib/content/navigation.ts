export type NavItem = { href: string; label: string };
export type NavGroup = { title: string; items: readonly NavItem[] };

export const APP_HOME = "/app";

export const LANDING_NAV: readonly NavItem[] = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#principles", label: "Why FLUX" },
  { href: "#security", label: "Security" },
  { href: "#faq", label: "FAQ" },
];

export const APP_NAV: readonly NavItem[] = [
  { href: APP_HOME, label: "Transfer" },
  { href: `${APP_HOME}/activity`, label: "Activity" },
];

export const FOOTER_NAV: readonly NavGroup[] = [
  { title: "Product", items: [...APP_NAV, { href: "/#networks", label: "Networks" }] },
  {
    title: "Learn",
    items: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#security", label: "Security" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
];
