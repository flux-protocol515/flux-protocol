import type { Step } from "@/components/ui/StepList";

export const TRANSFER = {
  eyebrow: "Sui and Robinhood Chain",
  title: "Transfer",
  description: "Move USDC and USDG between Sui and Robinhood Chain. Review the cost before you sign.",
  /** Shown until the live route loads; the route's own asset data replaces it. */
  assets: {
    sui: { symbol: "USDC", decimals: 6 },
    robinhood: { symbol: "USDG", decimals: 6 },
  },
  amountHint: "Enter the amount to send from your source wallet.",
  recipientHint: "The Robinhood Chain address that receives the USDG.",
  suiRecipientHint: "The Sui address that receives the USDC.",
  recipientError: "Enter a valid address: 0x followed by 40 characters.",
  suiRecipientError: "Enter a valid Sui address: 0x followed by 64 characters.",
  amountError: "Enter an amount greater than 0 with up to 6 decimals.",
  insufficientBalance: "Amount exceeds your available balance.",
  summaryPlaceholder: "After quote",
  unavailable: {
    title: "Route unavailable",
    body: "This direction is currently unavailable on the selected network.",
  },
  labels: {
    loading: "Loading route",
    connect: "Connect your Sui wallet",
    connectEvm: "Connect your EVM wallet",
    amount: "Enter an amount",
    insufficientBalance: "Insufficient balance",
    recipient: "Enter a recipient address",
    quote: "Get quote",
    refreshQuote: "Refresh quote",
    quoting: "Finding the best route",
    sign: "Sign in wallet",
    signing: "Confirm in your wallet",
    again: "Start another transfer",
    checked: "I checked, start a new transfer",
  },
  noQuote: "Amount is too small to cover network fees, or this route is temporarily unavailable. Try at least 1 USDC/USDG.",
  quoteExpired: "This quote has expired. Request a new quote before signing.",
  quoteMismatch: "The quote does not match your request. Request a new quote.",
  rejected: "You cancelled the request in your wallet. Nothing was sent.",
  notStarted: "The transfer could not be started. Nothing was sent. Try again.",
  uncertain: {
    title: "Your transaction may have been sent",
    body: "We lost contact before it was confirmed. Check Activity, your wallet history or the explorer before you try again, so you do not send it twice.",
    activity: "Open Activity",
  },
  suiSignatureIncomplete:
    "Signature was not completed, so nothing was sent. Using a Ledger? Open the Sui app on the device, or use a wallet that supports Sui on Ledger.",
  failedOnSui: "The transaction failed on Sui. Your funds were not moved.",
  trackTransfer: "Track this transfer",
  freeFee: "No provider fee",
  fees: {
    total: "Fees",
    network: "Network fee",
    delivery: "Delivery fee",
  },
};

export const TRANSFER_GUIDE = {
  title: "What happens next",
  steps: [
    { title: "Quote", description: "We check verified routes and show the full cost." },
    { title: "Sign", description: "Approve the transfer with the wallet on the source chain." },
    { title: "Sent", description: "Your transaction is confirmed on the source chain." },
    { title: "Bridging", description: "Your assets are swapped and sent to the destination chain." },
    { title: "Arrived", description: "Funds are confirmed on the destination chain." },
  ] satisfies Step[],
  notes: [
    "Wait for destination confirmation after signing.",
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
  connectDescription: "Connect the wallet you sent from to see your transfers.",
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
