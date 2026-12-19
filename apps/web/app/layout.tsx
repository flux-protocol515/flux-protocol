import type { Metadata } from "next";
import { IBM_Plex_Sans, Share_Tech_Mono, Tektur } from "next/font/google";
import type { ReactNode } from "react";
import { publicEnv } from "@/lib/public-env";
import "@/styles/tokens.css";
import "@/styles/base.css";

// Brand typefaces, self-hosted by next/font at build time.
const mono = Share_Tech_Mono({ weight: "400", subsets: ["latin"], variable: "--font-mono" });
const display = Tektur({ weight: ["700", "800"], subsets: ["latin"], variable: "--font-display-face" });
const sans = IBM_Plex_Sans({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "FLUX Protocol — Liquidity Beyond Chains",
  description: "Move USDC on Sui to USDG on Robinhood Chain, and back, from your own wallet.",
};

const FONT_VARIABLES = [mono.variable, display.variable, sans.variable].join(" ");

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-network={publicEnv.NEXT_PUBLIC_FLUX_NETWORK} className={FONT_VARIABLES}>
      <body>{children}</body>
    </html>
  );
}
