import type { Step } from "@/components/ui/StepList";

export const TRANSFER = {
  eyebrow: "Sui to Robinhood Chain",
  title: "Transfer",
  description:
    "Send USDC from Sui and receive USDG on Robinhood Chain with one Sui wallet. You see the full cost before you sign.",
  /** Shown until the live route loads; the route's own asset data replaces it. */
  sourceAsset: { symbol: "USDC", decimals: 6 },
  amountHint: "Amount of USDC to send from your Sui wallet.",
  recipientHint: "The Robinhood Chain address that receives the USDG.",
  suiRecipientHint: "The Sui address that receives the USDC.",
  recipientError: "Enter a valid address: 0x followed by 40 characters.",
  suiRecipientError: "Enter a valid Sui address: 0x followed by 64 characters.",
  amountError: "Enter an amount greater than 0 with up to 6 decimals.",
  summaryPlaceholder: "After quote",
  unavailable: {
    title: "Transfers are paused",
    body: "No route is open right now. Nothing was sent and nothing was signed.",
  },
  labels: {
    loading: "Loading route",
    connect: "Connect your Sui wallet",
    connectEvm: "Connect your EVM wallet",
    amount: "Enter an amount",
    recipient: "Enter a recipient address",
    quote: "Get quote",
    refreshQuote: "Refresh quote",
    quoting: "Finding the best route",
    sign: "Sign in wallet",
    signing: "Confirm in your wallet",
    again: "Start another transfer",
  },
  noQuote: "No route can take this transfer right now. Try a different amount.",
  quoteExpired: "This quote has expired. Request a new quote before signing.",
  quoteMismatch: "The quote does not match your request. Request a new quote.",
  rejected: "You cancelled the request in your wallet. Nothing was sent.",
  failedOnSui: "The transaction failed on Sui. Your funds were not moved.",
  submitted: {
    title: "Transfer started",
    body: "Your transaction is on Sui. Follow each stage until the funds arrive.",
    action: "Track this transfer",
  },
  freeFee: "No provider fee",
};

export const TRANSFER_GUIDE = {
  title: "What happens next",
  steps: [
    { title: "Quote", description: "We check verified routes and show the full cost." },
    { title: "Sign", description: "You approve one transaction in your Sui wallet." },
    { title: "Sent on Sui", description: "Your transaction is confirmed on the source chain." },
    { title: "Bridging", description: "Your USDC is swapped to USDG and sent to Robinhood Chain." },
    { title: "Arrived", description: "Funds are confirmed on Robinhood Chain." },
  ] satisfies Step[],
  notes: [
    "Signing on Sui does not mean the funds have arrived yet.",
    "The last bridge step cannot be reversed. Check the recipient address before you sign.",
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
  connectTitle: "Connect your wallet",
  connectDescription: "Connect the Sui wallet you sent from to see your transfers.",
  loadError: "Activity could not be loaded. Try again in a moment.",
};

export const TRANSACTION_DETAIL = {
  eyebrow: "Transfer",
  title: "Transfer details",
  description: "Live status of one transfer. This page refreshes on its own until the transfer is final.",
  back: "All transfers",
  notFound: "This transfer could not be found.",
  historyTitle: "Status history",
  pending: "Not yet",
  supportLabel: "Support reference",
  supportHint: "Include this transfer ID if you contact support about this transfer.",
};

export const WALLET = {
  connect: "Connect wallet",
  connecting: "Connecting",
  disconnect: "Disconnect wallet",
  choose: "Choose a wallet",
  noWallet: "No Sui wallet found. Install a Sui wallet extension, then reload this page.",
};
