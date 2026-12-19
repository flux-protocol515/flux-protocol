import type { Feature } from "@/components/landing/FeatureCard";
import type { Step } from "@/components/ui/StepList";

// Landing page copy. Figures and lists that will come from the API live in /data/landing.json.
export const HERO = {
  eyebrow: "Cross-chain liquidity for Sui and Robinhood Chain",
  title: "Move dollars between Sui and Robinhood Chain in minutes",
  description:
    "Swap USDC on Sui for USDG on Robinhood Chain, or the other way around. FLUX shows every fee before you sign and tracks the transfer until it lands.",
  primaryCta: "Launch app",
  secondaryCta: "See how it works",
};

export const ROUTE_PREVIEW = {
  eyebrow: "Example quote",
  title: "Your quote at a glance",
  send: "You send",
  receive: "Recipient gets",
};

export const HOW_IT_WORKS = {
  eyebrow: "How it works",
  title: "From one chain to the other in four steps",
  description: "Your wallet signs, FLUX handles the routing. You never hand over your keys.",
  steps: [
    {
      title: "Choose",
      description: "Pick a direction, then enter the amount and the address that receives it.",
    },
    {
      title: "Review",
      description:
        "See how much should arrive, every fee, the route and the expected time before you commit.",
    },
    {
      title: "Sign",
      description:
        "Approve the transfer in your own wallet: one transaction from Sui, two from Robinhood Chain.",
    },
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
      description: "Each fee has its own line in the quote, next to the minimum the swap may return.",
    },
    {
      icon: "route",
      title: "Established rails",
      description: "Transfers run on Circle CCTP, Uniswap and Paxos PATH. FLUX connects them into one flow.",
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
        "If the swap cannot run within 7 days, the funds go back to a refund address that was fixed when you started.",
    },
  ] satisfies Feature[],
};

export const SECURITY = {
  eyebrow: "Security",
  title: "Non-custodial by design",
  description:
    "FLUX coordinates the route but never holds your keys. Each transfer runs through its own contract with fixed terms.",
  guarantees: [
    "You sign every transaction in your own wallet.",
    "Recipient, fee, minimum amount and refund address are fixed before you sign.",
    "Quotes expire, so you never sign against a stale price.",
    "Duplicate submissions are blocked automatically.",
    "Every transfer keeps a full, timestamped status history.",
  ],
  never: {
    title: "FLUX will never",
    items: [
      "Ask for your seed phrase or private key",
      "Take custody of your funds",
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
        "Turn USDC on Sui into USDG on Robinhood Chain, and back, without juggling bridges and tabs.",
    },
    {
      icon: "building",
      title: "Treasuries and teams",
      description: "Rebalance between both chains with itemised costs and a record of every transfer.",
    },
    {
      icon: "code",
      title: "Builders",
      description: "Point users of your app to one place to move between Sui and Robinhood Chain.",
    },
  ] satisfies Feature[],
};

export const NETWORKS = {
  eyebrow: "Networks",
  title: "Supported networks",
  description:
    "Send from either chain and receive on the other. Both sides work with the wallets you already use.",
};

export const FAQ = {
  eyebrow: "FAQ",
  title: "Questions, answered",
  description: "The short answers. The docs cover fees, refunds and risks in full.",
};

export const FINAL_CTA = {
  eyebrow: "Get started",
  title: "Ready when you are",
  description: "Connect a wallet, enter an amount and see the full cost before you sign.",
  action: "Launch app",
};

export const FOOTER = {
  copyright: "© 2026 FLUX Protocol. All rights reserved.",
};
