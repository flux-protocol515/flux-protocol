# FLUX contracts

Non-custodial forwarding contracts for the second leg of a FLUX transfer. The same code runs on Sepolia
(testnet) and Ethereum (mainnet).

- `ForwarderFactory` derives a CREATE2 address per transfer that commits to the recipient, refund address, refund
  time and minimum output.
- `UsdgForwarder` can only swap its USDC to USDG on Uniswap v3, for at least that minimum, and send it through
  Paxos PATH to that recipient on Robinhood Chain. After the refund time it can return the USDC to the refund
  address instead. It has no owner.

The caller of `deployAndForward` (normally the FLUX keeper) pays the gas. Paxos delivers on Robinhood Chain and
takes its flat fee from the delivered USDG, so the recipient needs no gas.

A PATH send cannot be reversed. If Paxos refuses a transfer, the USDG is not returned.

## Setup

```bash
curl -L https://foundry.paradigm.xyz | bash && foundryup
cd contracts
forge install foundry-rs/forge-std --no-git
```

## Test

Tests run on Sepolia and Ethereum forks with the real USDC, USDG, Uniswap and PATH contracts.

```bash
ETHEREUM_RPC_URL=https://ethereum-rpc.publicnode.com npx dotenv -e ../.env.testnet -- forge test -vv
```

## Deploy (testnet)

Use a Foundry keystore account; never put the deployer key in an env file. Create it once and fund its address
with Sepolia ETH:

```bash
cast wallet import flux-testnet-deployer --interactive
```

Run from `contracts/`. `SEPOLIA_RPC_URL` is read from `.env.testnet`; the contract addresses come from
`script/Routes.sol`. Leave out `--broadcast` to simulate only.

```bash
npx dotenv -e ../.env.testnet -- forge script script/DeployForwarderFactory.s.sol --rpc-url sepolia --account flux-testnet-deployer --broadcast
```

Set the printed `ForwarderFactory` address as `FORWARDER_FACTORY_ADDRESS` in `.env.testnet`.

## Seed the Sepolia pool (testnet only)

The Sepolia USDC/USDG pool can drift far from 1:1, and FLUX then offers no quote. This script sells USDG until
the price is 1:1 and adds the remaining tokens as liquidity. The account needs about 100 USDG from
https://faucet.paxos.com.

```bash
npx dotenv -e ../.env.testnet -- forge script script/SeedTestnetPool.s.sol --rpc-url sepolia --account flux-testnet-deployer --broadcast
```
