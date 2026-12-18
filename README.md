# FLUX Protocol

**Liquidity Beyond Chains.**

Sui-powered cross-chain liquidity infrastructure for Robinhood Chain.

> **Status:** discovery (Phase 0). No route is live yet. FLUX will not present a route as executable until a
> verified provider returns a valid quote and transaction payload for it.

---

## Problem

Liquidity on Sui and financial applications on Robinhood Chain live in separate ecosystems. Moving assets
between them means comparing bridges and aggregators by hand, guessing at fees and timing, and watching two
chains manually with no clear signal of when funds have actually arrived.

## Solution

FLUX is a cross-chain routing and execution layer. The user picks a source asset on Sui and a destination asset
on Robinhood Chain, and FLUX:

1. Discovers routes that are actually executable through integrated providers.
2. Compares quotes: expected output, fees, estimated time, price impact, and provider.
3. Prepares the source transaction for the user to sign in their own Sui wallet.
4. Tracks the transfer from the source chain, through the provider, to confirmation on the destination chain.
5. Shows an honest status: pending, completed, failed, or needs recovery.

FLUX is **not a new bridge**. It relies on existing interoperability providers and their security models, and
it never holds user private keys.

## Target user

A DeFi user who holds assets on Sui and wants to use assets or applications on Robinhood Chain.

## User journey

1. Connect a Sui wallet.
2. Choose a source asset and amount.
3. Choose Robinhood Chain and a destination asset.
4. Request a quote, then review output, fees, route, and quote expiry.
5. Sign the source transaction in the wallet.
6. Follow the status in FLUX until the destination transaction hash appears.

Signing on the source chain does not mean the funds have arrived. FLUX only marks a transfer as completed once
it is confirmed on the destination chain.

## MVP scope

| In scope                                  | Out of scope                              |
| ----------------------------------------- | ----------------------------------------- |
| Sui wallet connection                     | A proprietary bridge or validator network |
| Robinhood Chain as destination            | Wrapped or synthetic tokens               |
| Quotes and route comparison               | Lending, borrowing, or liquidations       |
| Execution through an integrated provider  | An autonomous solver network              |
| Tracking through destination confirmation | Every token and chain from day one        |
| Transaction history                       | Guaranteed settlement time or price       |
| Admin configuration and monitoring        |                                           |

Initial route: USDC on Sui to USDG (Paxos Global Dollar, the native stablecoin of Robinhood Chain).

## Phases

| Phase                            | Focus                                                                                                |
| -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Phase 0: Feasibility**         | Verify providers, assets, APIs, wallets, and Robinhood Chain details. Hard prerequisite for the MVP. |
| **Phase 1: FLUX Router MVP**     | One complete, verifiable journey: Sui asset → verified route → Robinhood Chain asset.                |
| **Phase 2: Liquidity expansion** | More source chains, assets, and providers, route scoring, DEX integrations, a developer API.         |
| **Phase 3: FLUX Finance**        | Swap-to-lending, lending and borrowing integrations, yield routing. Separate security scope.         |

## Product principles

- **Honest numbers.** Estimates are always distinguished from guaranteed values. Quotes, fees, and ETAs are never invented.
- **Non-custodial.** FLUX never asks for, stores, or uses a user's seed phrase or private key.
- **Only what is proven.** Routes, assets, and providers appear only after they pass verification.
- **Recoverable.** Every failure has a clear state, guidance, and a support reference.
- **Stoppable.** Kill switches exist per provider, per route, and per asset.

## MVP success criteria

The MVP is ready for a controlled release when a user can complete a real transfer from Sui to Robinhood Chain
over a verified route: accurate quotes, a recorded source transaction, verified destination settlement, correct
failed and pending states, no duplicate executions from duplicate requests, and security review findings
resolved. A demo with mocked quotes does not count.

## License

Copyright © 2026 FLUX Protocol. All rights reserved. See [LICENSE](LICENSE).
