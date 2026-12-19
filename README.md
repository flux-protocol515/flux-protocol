# FLUX Protocol

**Liquidity Beyond Chains.**

Cross-chain transfers between Sui and Robinhood Chain, from your own wallet.

FLUX turns USDC on Sui into USDG on Robinhood Chain, and back, in one flow. It is live at
[fluxprotocol.network](https://fluxprotocol.network).

> The FLUX contracts have not been audited by an independent firm yet.

---

## Problem

Liquidity on Sui and financial applications on Robinhood Chain live in separate ecosystems. Moving dollars
between them means chaining a bridge, a swap and a second bridge by hand, holding gas on a chain in the middle,
and watching several explorers with no clear signal of when the funds have arrived.

## Solution

FLUX joins those steps into one transfer. The user picks a direction, an amount and a recipient, and FLUX:

1. Quotes the estimated output, the minimum swap result, every fee and the expected time.
2. Prepares the transaction for the user to sign in their own wallet.
3. Carries the transfer through Ethereum without the user needing gas or a wallet action there.
4. Tracks it until it is confirmed on the destination chain, with a clear status at every stage.

FLUX is **not a new bridge**. It connects established services, relies on their security models, and never holds
user private keys.

## How it works

Both directions use the same route, with the swap on Ethereum in the middle:

| Direction              | Route                                                                      |
| ---------------------- | -------------------------------------------------------------------------- |
| Sui to Robinhood Chain | USDC → Circle CCTP → Uniswap swap to USDG → Paxos PATH → USDG to recipient |
| Robinhood Chain to Sui | USDG → Paxos PATH → Uniswap swap to USDC → Circle CCTP → USDC to recipient |

Each transfer gets its own one-use contract on Ethereum. The recipient, minimum swap result, fee and refund
address are fixed before the user signs, and the contract has no owner who could change them. If the swap has not
run within 7 days, the contract can only return the full balance to the refund address, on Ethereum.

## Target user

A DeFi user who holds dollars on Sui or Robinhood Chain and wants to use them on the other side.

## User journey

1. Connect the sending wallet: a Sui wallet or an EVM wallet.
2. Choose the direction, the amount and the recipient address.
3. Review the output, fees, route and quote expiry.
4. Sign in the wallet: one transaction from Sui, two from Robinhood Chain.
5. Follow the status until the destination transaction appears.

Signing on the source chain does not mean the funds have arrived. FLUX only marks a transfer as completed once
it is confirmed on the destination chain.

## Scope

| What FLUX does                             | What FLUX does not do                    |
| ------------------------------------------ | ---------------------------------------- |
| USDC on Sui to USDG on Robinhood Chain     | Run its own bridge or validator network  |
| USDG on Robinhood Chain to USDC on Sui     | Issue wrapped or synthetic tokens        |
| Itemised quotes with a minimum swap result | Hold user funds or private keys          |
| Tracking through destination confirmation  | Guarantee settlement time or price       |
| Transfer history per wallet                | Offer lending, borrowing or liquidations |

## Roadmap

| Stage                   | Focus                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| **FLUX Router**         | Live: transfers between Sui and Robinhood Chain in both directions.                          |
| **Liquidity expansion** | More source chains, assets and providers, route scoring, DEX integrations, a developer API.  |
| **FLUX Finance**        | Swap-to-lending, lending and borrowing integrations, yield routing. Separate security scope. |

## Product principles

- **Honest numbers.** Estimates are always distinguished from minimum values. Quotes and fees are never invented.
- **Non-custodial.** FLUX never asks for, stores, or uses a user's seed phrase or private key.
- **Only what is proven.** Routes, assets, and providers appear only after they pass verification.
- **Recoverable.** Every failure has a clear state, guidance, and a support reference.
- **Stoppable.** Kill switches exist per provider, per route, and per asset.

## License

Copyright © 2026 FLUX Protocol. All rights reserved. See [LICENSE](LICENSE).
