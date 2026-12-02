# DeFiStack

A DeFi staking demo with Solidity smart contracts and a React + Vite web app. Connect an injected browser wallet on Sepolia to mint test STK, stake it, withdraw it, and claim RWD rewards.

> **Testnet demo only.** These contracts are unaudited and are not intended for real funds or production use. `StakingToken.mint` is intentionally public, so anyone can mint STK. Use a test wallet and Sepolia ETH only.

## Features

- Connect and disconnect an injected wallet, and switch to Sepolia.
- View STK balance, staked balance, pending RWD rewards, RWD balance, and the current APR.
- Mint STK, approve and stake it, withdraw a chosen amount, or claim accrued rewards.
- Reward accrual is based on the configured APR and elapsed time.
- Owner controls include changing APR, pausing and unpausing staking operations, and transferring ownership in two steps.
- Hardhat tests cover staking, withdrawals, reward claims, pausing, APR updates, and ownership transfer.

## Project layout

```text
DeFi-App/       React + Vite frontend
DeFi-contract/  Solidity contracts, Hardhat configuration, scripts, and tests
```

The contracts are `StakingToken` (STK), `RewardToken` (RWD), and `Staking`. The deployment script deploys the tokens and staking contract, then authorizes the staking contract to mint RWD rewards.

## Requirements

- Node.js 22 or later and npm
- An injected browser wallet, such as MetaMask
- Sepolia test ETH for wallet transactions and contract deployment

## Run the frontend

Install dependencies and configure the deployed Sepolia contract addresses:

```bash
cd DeFi-App
npm install
```

Copy `.env.example` to `.env.local` and fill in the values:

```dotenv
VITE_SEPOLIA_RPC_URL=
VITE_STAKING_ADDRESS=
VITE_STAKING_TOKEN_ADDRESS=
VITE_REWARD_TOKEN_ADDRESS=
```

`VITE_SEPOLIA_RPC_URL` is optional; when blank, the app uses the default public Sepolia RPC. The three contract addresses are required. Vite variables are included in browser code, so only use public values here—never put a private key or other secret in a `VITE_` variable.

Start the development server:

```bash
npm run dev
```

Other frontend commands:

```bash
npm run build
npm run preview
npm run lint
```

Open the local URL printed by Vite, connect a wallet, and ensure it is set to Sepolia.

## Test and deploy the contracts

Install dependencies:

```bash
cd DeFi-contract
npm install
```

Run the Hardhat tests:

```bash
npx hardhat test
```

For a local deployment, run:

```bash
npx hardhat run scripts/deploy.js
```

To deploy to Sepolia, create a `.env` file in `DeFi-contract/` with an RPC endpoint, a funded test wallet private key, and (optionally) an Etherscan API key:

```dotenv
SEPOLIA_RPC_URL=
PRIVATEKEY=
ETHERSCAN_API_KEY=
```

Do not commit this file or share the private key. Then deploy:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

The script prints the addresses for `StakingToken`, `RewardToken`, and `Staking`. Copy those addresses into the corresponding `VITE_*_ADDRESS` entries in `DeFi-App/.env.local`, then start or rebuild the frontend.

## Important contract behavior

- STK uses 18 decimals and its mint function is public in this demo; minted tokens have no real-world value.
- The default staking APR is 10%. The contract owner can change it to any non-zero value.
- Rewards are minted by `RewardToken` when a user claims them. The deployment script sets the staking contract as the authorized reward minter.
- The owner can pause staking, withdrawals, and reward claims. Read-only contract data remains available.
- The app is currently configured for Sepolia; this is not a mainnet deployment guide.

## Technology

- **Frontend:** React, Vite, wagmi, viem, and TanStack Query
- **Contracts:** Solidity 0.8.39, Hardhat 3, ethers.js, and OpenZeppelin Contracts
