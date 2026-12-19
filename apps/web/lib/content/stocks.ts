import type { Step } from "@/components/ui/StepList";

export const STOCKS = {
  eyebrow: "Robinhood Chain",
  title: "Stocks",
  description: "Buy stock tokens with USDC on Sui. You sign once, and the tokens arrive at your address.",
  listTitle: "Choose a stock",
  searchLabel: "Search by name or symbol",
  noMatch: "No stock matches your search.",
  showAll: (count: number) => `Show all ${count} stocks`,
  showLess: "Show fewer",
  loading: "Loading stocks",
  buy: "Buy",
  sell: "Sell",
  sellHint: "The Sui address that receives the USDC.",
  sellNote: "Your wallet signs a permit (or approval) and sells the stock into USDC on Sui in one flow.",
  perOrderLimit: "Limit per order",
  unavailable: "Unavailable",
  loadError: "Stocks could not be loaded. Try again in a moment.",
  emptyTitle: "No stocks available yet",
  emptyDescription: "Stocks appear here as soon as they can be bought.",
  networkTitle: "Switch to Mainnet",
  networkDescription: "Stock tokens only exist on Mainnet. Change the network at the top of the page.",
  pausedTitle: "This stock cannot be bought right now",
  pausedBody: "Purchases are paused, or there is not enough liquidity. Choose another stock or try later.",
  recipientHint: "The Robinhood Chain address that receives the stock tokens. Use a wallet you control.",
  useWallet: "Use my connected wallet",
  aboveLimit: "Above the limit for this stock",
  quoteFailed: "The quote could not be loaded. Nothing was sent. Try again.",
  fallbackNote:
    "If the stock cannot be bought at this minimum within about an hour, you receive USDG at the same address instead.",
  statusBuying: "Buying stock",
  statusReceived: "Stock received",
  statusFallback: "Received as USDG",
  received: "You received",
  completedTitle: "Purchase completed",
  fallbackReceived: "USDG, because the stock could not be bought at your minimum",
};

export const STOCK_MARKET = {
  title: "Stocks on Robinhood Chain",
  period: "24h",
  noPrice: "No price yet",
  halted: "Trading halted",
};

export const STOCK_CHART = {
  eyebrow: "Market",
  price: "Latest price per share",
  empty: "There is no chart for this stock yet.",
  credit: (listing: string) => `${listing} chart by TradingView`,
  note: "The chart shows the price on the stock exchange with a delay. What you pay is in your quote and can differ slightly.",
};

export const STOCK_SUMMARY = {
  send: "You send",
  receive: "You receive (estimated)",
  minimum: "Minimum if bought",
  price: "Price per share",
  reference: "Reference price",
  network: "Network fee",
  delivery: "Delivery fee",
  time: "Estimated time",
  expires: "Quote expires",
  route: "Route",
};

/** Last stage of a purchase, in place of the one for plain transfers. */
export const PURCHASE_STEP: Step = {
  title: "Buying",
  description: "Your USDG buys the stock, which goes straight to your address.",
};

export const STOCK_HOLDINGS = {
  title: "Your stocks",
  connect: "Connect your EVM wallet to see the stocks it holds.",
  empty: "This wallet holds none of the listed stocks.",
  error: "Balances could not be loaded.",
};

export const STOCK_GUIDE = {
  title: "How buying works",
  steps: [
    { title: "Choose", description: "Pick a stock and enter how much USDC to spend." },
    { title: "Sign once", description: "Approve the payment in your Sui wallet." },
    { title: "Bridge", description: "Your USDC moves to Robinhood Chain as USDG." },
    { title: "Buy", description: "The USDG buys the stock at your minimum or better." },
    { title: "Receive", description: "The tokens go straight to your address." },
  ] satisfies Step[],
  notes: [
    "Stock tokens follow the price of a stock. They do not make you a shareholder.",
    "Prices move while your payment is on its way, also when the stock market is closed.",
    "The issuer can pause or block stock tokens.",
    "Selling back to USDC on Sui is not available in FLUX yet.",
  ],
};
