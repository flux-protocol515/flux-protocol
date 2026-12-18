import type { Feature } from "@/components/landing/FeatureCard";
import type { Step } from "@/components/ui/StepList";

// Landing page copy. Figures and lists that will come from the API live in /data/landing.json.
export const HERO = {
  eyebrow: "Cross-chain liquidity for Sui and Robinhood Chain",
  title: "Move dollars from Sui to Robinhood Chain in minutes",
  description:
    "Send USDC on Sui, receive USDG on Robinhood Chain. FLUX finds the best route, shows every fee before you sign and tracks the transfer until it lands.",
  primaryCta: "Launch app",
  secondaryCta: "See how it works",
};

export const ROUTE_PREVIEW = {
  eyebrow: "Example quote",
  title: "Best route found",
  send: "You send",
  receive: "Recipient gets",
};

export const HOW_IT_WORKS = {
  eyebrow: "How it works",
  title: "From Sui to Robinhood Chain in four steps",
  description: "Your wallet signs, FLUX handles the routing. You never hand over your keys.",
  steps: [
    {
      title: "Choose",
      description: "Enter the USDC amount on Sui and the Robinhood Chain address that receives it.",
    },
    {
      title: "Compare",
      description: "See how much USDG arrives, every fee, the route and the expected time before you commit.",
    },
    { title: "Sign", description: "Approve a single transaction in your own Sui wallet." },
    { title: "Track", description: "Follow each stage live until the funds are confirmed on arrival." },
  ] satisfies Step[],
};

export const PRINCIPLES = {
  id: "principles",
  eyebrow: "Why FLUX",
  title: "Clarity at every step",
  description: "Moving money across chains should feel as predictable as a bank transfer.",
  items: [
    {
      icon: "eye",
      title: "Every fee up front",
      description: "Network and protocol fees are itemised before you sign. What you see is what you pay.",
    },
    {
      icon: "route",
      title: "Best available route",
      description:
        "FLUX compares verified routes and picks the one that delivers the most to your recipient.",
    },
    {
      icon: "clock",
      title: "Live status",
      description: "Each transfer shows where it is, what happens next and how long it should take.",
    },
    {
      icon: "refresh",
      title: "Clear recovery",
      description:
        "If a route fails, the app walks you through the refund step by step. Nothing is left in limbo.",
    },
  ] satisfies Feature[],
};

export const SECURITY = {
  eyebrow: "Security",
  title: "Non-custodial by design",
  description:
    "FLUX coordinates the route. Custody never changes hands, and no credentials ever reach your browser.",
  guarantees: [
    "You sign every transaction in your own wallet.",
    "Routes are verified end to end before they go live.",
    "Quotes expire, so you never sign against a stale price.",
    "Duplicate submissions are blocked automatically.",
    "Every transfer keeps a full, timestamped status history.",
  ],
  never: {
    title: "FLUX will never",
    items: [
      "Ask for your seed phrase or private key",
      "Hold your funds between chains",
      "Move funds without your signature",
      "Reveal a fee only after you sign",
    ],
  },
};

export const USE_CASES = {
  id: "use-cases",
  eyebrow: "Built for",
  title: "One route, many ways to use it",
  items: [
    {
      icon: "wallet",
      title: "Traders",
      description:
        "Turn USDC on Sui into USDG for Robinhood Chain markets without juggling bridges, tabs and guesswork.",
    },
    {
      icon: "building",
      title: "Treasuries and teams",
      description: "Rebalance funds across chains with itemised costs and a record of every transfer.",
    },
    {
      icon: "code",
      title: "Builders",
      description: "Send users from your Sui app to Robinhood Chain through a route you can rely on.",
    },
  ] satisfies Feature[],
};

export const NETWORKS = {
  eyebrow: "Networks",
  title: "Supported networks",
  description: "Send from Sui, receive on Robinhood Chain. Both sides work with the wallets you already use.",
};

export const FAQ = {
  eyebrow: "FAQ",
  title: "Questions, answered",
  description: "Everything you need to know before your first transfer.",
};

export const FINAL_CTA = {
  eyebrow: "Get started",
  title: "Ready when you are",
  description: "Connect a Sui wallet, get a quote and send your first transfer in under a minute.",
  action: "Launch app",
};

export const FOOTER = {
  copyright: "© 2026 FLUX Protocol. All rights reserved.",
};
