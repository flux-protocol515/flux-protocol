export type NavItem = { href: string; label: string };
export type NavGroup = { title: string; items: readonly NavItem[] };

export const APP_HOME = "/app";
export const ACTIVITY_HREF = `${APP_HOME}/activity`;
export const DOCS_HREF = "/docs";
export const X_URL = "https://x.com/FluxProt";

export const LANDING_NAV: readonly NavItem[] = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#principles", label: "Why FLUX" },
  { href: "#security", label: "Security" },
  { href: "#faq", label: "FAQ" },
  { href: DOCS_HREF, label: "Docs" },
];

export const APP_NAV: readonly NavItem[] = [
  { href: APP_HOME, label: "Transfer" },
  { href: ACTIVITY_HREF, label: "Activity" },
  { href: DOCS_HREF, label: "Docs" },
];

export const FOOTER_NAV: readonly NavGroup[] = [
  {
    title: "Product",
    items: [
      { href: APP_HOME, label: "Transfer" },
      { href: ACTIVITY_HREF, label: "Activity" },
      { href: "/#networks", label: "Networks" },
    ],
  },
  {
    title: "Learn",
    items: [
      { href: DOCS_HREF, label: "Docs" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#security", label: "Security" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
];
