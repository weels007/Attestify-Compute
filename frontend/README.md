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