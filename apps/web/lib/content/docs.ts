import type { TransactionStatus } from "@flux/domain";
import type { FaqItem } from "@/components/ui/FaqList";
import type { Step } from "@/components/ui/StepList";
import type { SummaryItem } from "@/components/ui/SummaryList";
import type { Tone } from "@/components/ui/tone";

/** One piece of a docs section. Add a kind here and a case in DocsBlock to support more. */
export type DocsBlockContent =
  | { kind: "text"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "steps"; steps: readonly Step[] }
  | { kind: "list"; items: readonly string[] }
  | { kind: "facts"; items: readonly SummaryItem[] }
  | { kind: "notice"; tone: Tone; title: string; text: string }
  | { kind: "statuses"; items: readonly StatusMeaning[] }
  | { kind: "contracts" }
  | { kind: "faq"; items: readonly FaqItem[] };

export type StatusMeaning = { status: TransactionStatus; meaning: string };

export type DocsSectionContent = { id: string; title: string; blocks: readonly DocsBlockContent[] };

export const DOCS = {
  eyebrow: "Documentation",
  title: "How FLUX works",
  description:
    "What happens to your money between Sui and Robinhood Chain, what it costs, and what to do when a transfer does not go as planned.",
  contents: "On this page",
};

const OVERVIEW: DocsSectionContent = {
  id: "overview",
  title: "Overview",
  blocks: [
    {
      kind: "text",
      text: "FLUX moves digital dollars between Sui and Robinhood Chain. You send USDC on Sui and the recipient gets USDG on Robinhood Chain, or the other way around. Both tokens are issued to track the US dollar.",
    },
    {
      kind: "text",
      text: "FLUX is not a bridge of its own. It connects three existing services into one transfer: Circle CCTP moves USDC, Uniswap swaps between USDC and USDG on Ethereum, and Paxos PATH moves USDG.",
    },
    {
      kind: "facts",
      items: [
        { label: "Networks", value: "Sui, Robinhood Chain" },
        { label: "Assets", value: "USDC on Sui, USDG on Robinhood Chain" },
        { label: "Estimated time", value: "About 10 minutes" },
        { label: "Quote valid for", value: "5 minutes" },
        { label: "Refund opens after", value: "7 days" },
      ],
    },
  ],
};

const GETTING_STARTED: DocsSectionContent = {
  id: "getting-started",
  title: "Make a transfer",
  blocks: [
    {
      kind: "steps",
      steps: [
        {
          title: "Connect the sending wallet",
          description:
            "A Sui wallet to send from Sui, or an EVM wallet to send from Robinhood Chain. The receiving side only needs an address.",
        },
        {
          title: "Enter the amount and the recipient",
          description: "Use an address that you control yourself, not a deposit address of an exchange.",
        },
        {
          title: "Check the quote",
          description:
            "It shows the estimated amount, the minimum the swap may return, each fee and the expected time.",
        },
        {
          title: "Sign in your wallet",
          description:
            "From Sui you sign one transaction. From Robinhood Chain you sign two: one that lets PATH use the exact USDG amount, and one that sends it.",
        },
        {
          title: "Follow it in Activity",
          description:
            "The page updates on its own. You can close it, because the transfer continues without it.",
        },
      ],
    },
    {
      kind: "list",
      items: [
        "Sending from Sui needs a little SUI for gas.",
        "Sending from Robinhood Chain needs a little ETH on Robinhood Chain for gas.",
        "The recipient needs no gas to receive.",
      ],
    },
  ],
};

const ROUTE: DocsSectionContent = {
  id: "route",
  title: "What happens on chain",
  blocks: [
    {
      kind: "text",
      text: "Every transfer passes through Ethereum, because that is where USDC and USDG can be swapped. Each transfer gets its own one-use contract there, called a forwarder. Its address is derived from the recipient, the refund address, the refund time, the minimum amount and the fee, so none of these can change after you sign.",
    },
    { kind: "heading", text: "Sui to Robinhood Chain" },
    {
      kind: "steps",
      steps: [
        { title: "Burn on Sui", description: "Circle CCTP burns your USDC and confirms the burn." },
        { title: "Mint on Ethereum", description: "The same amount of USDC is minted to your forwarder." },
        {
          title: "Swap",
          description:
            "The forwarder swaps USDC to USDG on Uniswap, or stops if the result is below the minimum.",
        },
        {
          title: "Deliver",
          description:
            "Paxos PATH burns the USDG on Ethereum and mints it to the recipient on Robinhood Chain.",
        },
      ],
    },
    { kind: "heading", text: "Robinhood Chain to Sui" },
    {
      kind: "steps",
      steps: [
        {
          title: "Burn on Robinhood Chain",
          description: "Paxos PATH burns your USDG and signs a permit to mint it.",
        },
        { title: "Mint on Ethereum", description: "The USDG is minted to your forwarder." },
        {
          title: "Swap",
          description:
            "The forwarder swaps USDG to USDC on Uniswap, or stops if the result is below the minimum.",
        },
        {
          title: "Deliver",
          description: "Circle CCTP burns the USDC on Ethereum and mints it to the recipient on Sui.",
        },
      ],
    },
    {
      kind: "text",
      text: "A FLUX service called the keeper submits the steps after your signature. It can only trigger what the forwarder already allows. Anyone else can trigger the same steps, so your transfer does not depend on FLUX alone.",
    },
  ],
};

const FEES: DocsSectionContent = {
  id: "fees",
  title: "Fees",
  blocks: [
    {
      kind: "text",
      text: "Fees are taken from the amount you send, and the estimated amount in the quote already has them deducted. There is no separate FLUX protocol fee.",
    },
    {
      kind: "facts",
      items: [
        { label: "Network fee", value: "Follows Ethereum gas" },
        { label: "Delivery fee", value: "Set by Paxos" },
        { label: "Swap", value: "0.01% + price impact" },
        { label: "Circle CCTP", value: "No fee" },
        { label: "Your own gas", value: "Paid when you sign" },
      ],
    },
    {
      kind: "list",
      items: [
        "The network fee pays for the Ethereum steps that the keeper submits. It is the estimated gas cost plus a 50% margin, because gas can rise before those steps run.",
        "The network fee is fixed once you accept the quote. It does not go up if gas rises, and the difference is not returned if gas falls.",
        "The network fee does not depend on the amount, so small transfers pay relatively more.",
        "The delivery fee only applies when you send to Robinhood Chain. The quoted fee is an indication, because Paxos sets the final amount when it signs the transfer.",
        "The minimum is 0.5% below the quoted swap result. If the market moves further than that, the swap does not run.",
      ],
    },
  ],
};

const STATUSES: DocsSectionContent = {
  id: "statuses",
  title: "Transfer statuses",
  blocks: [
    {
      kind: "statuses",
      items: [
        {
          status: "AWAITING_USER_SIGNATURE",
          meaning: "Nothing has been sent yet. Approve the transaction in your wallet.",
        },
        { status: "SOURCE_SUBMITTED", meaning: "Your transaction was sent and is waiting for confirmation." },
        { status: "SOURCE_CONFIRMED", meaning: "Your transaction is final on the source chain." },
        {
          status: "PROVIDER_PROCESSING",
          meaning: "The funds are on their way through Ethereum. You do not need to do anything.",
        },
        {
          status: "DESTINATION_SUBMITTED",
          meaning: "The swap is done and the last step to the recipient is running.",
        },
        { status: "COMPLETED", meaning: "The funds are confirmed in the recipient's wallet." },
        { status: "QUOTE_EXPIRED", meaning: "The quote was not signed in time. Nothing was sent." },
        {
          status: "SOURCE_FAILED",
          meaning: "Your transaction failed or was never found on the source chain.",
        },
        {
          status: "REFUND_PENDING",
          meaning: "The swap did not run in time, so the funds are being returned on Ethereum.",
        },
        {
          status: "REFUNDED",
          meaning: "The funds were returned on Ethereum, not on the chain you sent from.",
        },
        {
          status: "MANUAL_REVIEW",
          meaning: "An automatic step could not finish, so a person has to look at it. Keep the transfer ID.",
        },
      ],
    },
  ],
};

const REFUNDS: DocsSectionContent = {
  id: "refunds",
  title: "Refunds and recovery",
  blocks: [
    {
      kind: "text",
      text: "If the funds reached the forwarder but were not swapped within 7 days of the quote, the forwarder returns the full balance without a network fee. Anyone can trigger this, and the money can only go to the refund address fixed at the start.",
    },
    {
      kind: "facts",
      items: [
        { label: "Sent from Sui", value: "USDC to the recipient" },
        { label: "Sent from Robinhood Chain", value: "USDG to the sender" },
      ],
    },
    {
      kind: "notice",
      tone: "warning",
      title: "Use an address you control on Ethereum too",
      text: "Refunds arrive on Ethereum. A normal EVM wallet has the same address on both chains. An exchange deposit address or a smart contract wallet may not, and a refund sent there can be lost.",
    },
    { kind: "heading", text: "When a refund is not possible" },
    {
      kind: "list",
      items: [
        "Once the forwarder has swapped the funds and sent them on, the transfer cannot be reversed.",
        "A mint permit from Paxos expires after about 23 hours. FLUX submits it well before that, but if it does expire, recovery depends on Paxos.",
        "If Paxos refuses a transfer after the USDG was burned, the USDG is not returned automatically.",
      ],
    },
  ],
};

const CONTRACTS: DocsSectionContent = {
  id: "contracts",
  title: "Networks and contracts",
  blocks: [
    {
      kind: "text",
      text: "These are the tokens and third-party contracts that a transfer uses. Check them in an explorer before you trust a token with the same name.",
    },
    { kind: "contracts" },
  ],
};

const RISKS: DocsSectionContent = {
  id: "risks",
  title: "Risks",
  blocks: [
    {
      kind: "list",
      items: [
        "A transfer relies on Circle, Uniswap, Paxos, Ethereum, Sui and Robinhood Chain. A problem or pause at any of them can delay or stop it.",
        "Circle and Paxos can freeze their tokens and can refuse a transfer.",
        "USDC and USDG are meant to be worth one US dollar each, but their price can differ.",
        "A wrong recipient address cannot be corrected after you sign.",
        "Arrival times are estimates, not a promise.",
      ],
    },
  ],
};

const STOCKS: DocsSectionContent = {
  id: "stocks",
  title: "Buying stocks (RWA)",
  blocks: [
    {
      kind: "text",
      text: "On Mainnet, you can buy tokenized stocks natively on Robinhood Chain using USDC on Sui with a single Sui wallet signature. Stock tokens are delivered straight to your EVM address on Robinhood Chain.",
    },
    {
      kind: "steps",
      steps: [
        {
          title: "Bridge and swap to USDG",
          description:
            "Your USDC moves via Circle CCTP to Ethereum, swaps into USDG on Uniswap, and travels through Paxos PATH to a one-use StockReceiver contract on Robinhood Chain.",
        },
        {
          title: "Buy the stock at your minimum",
          description:
            "The keeper deploys the StockReceiver and swaps USDG into the stock token on Uniswap, sending the shares directly to your recipient address.",
        },
        {
          title: "USDG fallback if conditions change",
          description:
            "If the stock cannot be bought at or above your locked minimum within about an hour (or if the token is paused), the contract returns USDG to your recipient address instead.",
        },
      ],
    },
    {
      kind: "list",
      items: [
        "Fees: you pay Ethereum gas (network fee), Paxos delivery (delivery fee), and Uniswap pool fees. FLUX takes no extra protocol fee.",
        "Tokenized exposure only: stock tokens are tokenized debt/exposure, not direct equity ownership, and carry no shareholder voting rights.",
        "Issuer controls & market hours: the issuer can pause tokens or blocklist addresses, and liquidity/spreads may widen outside US market hours.",
        "Regional restrictions: stock purchases are blocked from restricted jurisdictions (including US, CA, GB, and CH).",
      ],
    },
  ],
};

const FAQ: DocsSectionContent = {
  id: "faq",
  title: "FAQ",
  blocks: [
    {
      kind: "faq",
      items: [
        {
          question: "Can FLUX take or redirect my funds?",
          answer:
            "The forwarder has no owner. It can only pay the fee in your quote, swap the rest and send it to your recipient, or return everything to the refund address.",
        },
        {
          question: "Why did my quote return no route?",
          answer:
            "The amount may be too small to cover the fees, or Paxos may have paused the route or reached its limit for now. Try a different amount or try again later.",
        },
        {
          question: "Why are the fees high for a small transfer?",
          answer: "The network fee pays for Ethereum gas, which costs the same for every amount.",
        },
        {
          question: "My transfer is taking longer than estimated. What should I do?",
          answer:
            "Open it in Activity and check its status. While it says Bridging or Arriving, you do not need to do anything. Do not send it again, because that starts a second transfer.",
        },
        {
          question: "Will FLUX ever contact me for my seed phrase?",
          answer:
            "No. Nobody from FLUX will ask for your seed phrase, private key or a payment to release a transfer.",
        },
      ],
    },
  ],
};

export const DOCS_SECTIONS: readonly DocsSectionContent[] = [
  OVERVIEW,
  GETTING_STARTED,
  ROUTE,
  FEES,
  STATUSES,
  REFUNDS,
  CONTRACTS,
  STOCKS,
  RISKS,
  FAQ,
];
