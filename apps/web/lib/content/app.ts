import type { Step } from "@/components/ui/StepList";

export const TRANSFER = {
  eyebrow: "Sui to Robinhood Chain",
  title: "Transfer",
  description: "Send USDC from Sui to Robinhood Chain. You see the full cost before you sign.",
  asset: { symbol: "USDC", decimals: 6 },
  amountHint: "Your balance appears after you connect a wallet.",
  recipientHint: "The Robinhood Chain address that receives the funds.",
  recipientError: "Enter a valid address: 0x followed by 40 characters.",
  amountError: "Enter an amount greater than 0 with up to 6 decimals.",
  summaryPlaceholder: "After quote",
  unavailable: {
    title: "No verified route yet",
    body: "Transfers open once a provider passes verification. Nothing was sent and nothing was signed.",
  },
};

export const TRANSFER_GUIDE = {
  title: "What happens next",
  steps: [
    { title: "Quote", description: "We check verified routes and show the full cost." },
    { title: "Sign", description: "You approve one transaction in your Sui wallet." },
    { title: "Sent on Sui", description: "Your transaction is confirmed on the source chain." },
    { title: "Bridging", description: "The provider moves the funds across chains." },
    { title: "Arrived", description: "Funds are confirmed on Robinhood Chain." },
  ] satisfies Step[],
  notes: [
    "Signing on Sui does not mean the funds have arrived yet.",
    "Estimates are not guarantees. Final amounts come from the chain.",
    "FLUX will never ask for your seed phrase.",
  ],
};

export const ACTIVITY = {
  eyebrow: "History",
  title: "Activity",
  description: "Every transfer you start appears here with its live status.",
  emptyTitle: "No transfers yet",
  emptyDescription: "When you send your first transfer, you can follow each stage from here.",
  emptyAction: "Start a transfer",
  guideTitle: "Status guide",
};

export const WALLET = {
  connect: "Connect wallet",
  unavailable: "Wallet connection arrives with the MVP.",
};
