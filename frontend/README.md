# Attestify Compute Frontend

Glossy React + Vite frontend for the Attestify Compute GenLayer contract.

## Stack

- React + TypeScript + Vite
- RainbowKit + wagmi + viem (EVM wallet connectors, 69+ wallets via WalletConnect/RainbowKit)
- genlayer-js (GenLayer Studionet read/write)

## Setup

```bash
cd frontend
npm install
cp .env.example .env
# set VITE_WALLETCONNECT_PROJECT_ID
npm run dev
```

### WalletConnect / Reown setup

1. Create a project at [Reown Cloud](https://cloud.reown.com/).
2. Set `VITE_WALLETCONNECT_PROJECT_ID` in `.env` (and in Vercel env vars for production).
3. Add your allowed domains in the project settings, e.g. `http://localhost:5173` and `https://attestify-compute.vercel.app`.
4. If the project ID is missing, the app falls back to injected wallets only (no WalletConnect 400 errors).

## Contract

- Network: GenLayer Studionet (chain 61999)
- Contract: `0x886C1dc14163f113f50669F0755AabbB89249D20`

## Features

- Landing page + task navigation
- Read: task count, task list, task detail, verdict
- Write: create, submit proof, resolve, claim, retry, finalize, cancel, refund
- Error handling: UI error notices, error boundary, tx status
- Bug report floating button
- EVM wallet connection via RainbowKit/wagmi