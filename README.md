<div align="center">

# Attestify Compute

**Verifiable off-chain compute, adjudicated and settled on GenLayer.**

[![GenLayer](https://img.shields.io/badge/GenLayer-Studionet-0b1220?style=for-the-badge&labelColor=1a2433&color=f0c46c)](https://docs.genlayer.com/)
[![Contract](https://img.shields.io/badge/Contract-Live-0b1220?style=for-the-badge&labelColor=1a2433&color=7ce7e1)](https://explorer-studio.genlayer.com/address/0x886C1dc14163f113f50669F0755AabbB89249D20)
[![Tests](https://img.shields.io/badge/Direct_Tests-11_Passed-0b1220?style=for-the-badge&labelColor=1a2433&color=7ee081)](#testing)

Requesters escrow GEN, workers submit public evidence, and GenLayer validators adjudicate the result before on-chain settlement.

[Frontend](#frontend) · [Contract](#smart-contract) · [Testing](#testing) · [Docs](#documentation) · [Deployment](#deployment)

</div>

---

## Overview

Attestify Compute is an MVP **adjudicated proof-of-compute marketplace**. It is not a cryptographic ZK proof system; instead, it uses GenLayer Intelligent Contracts to fetch public evidence, evaluate it with an LLM, and settle escrow based on validator consensus.

| Layer | Responsibility |
|---|---|
| **On-chain (GenLayer)** | Task escrow, evidence references, LLM adjudication, equivalence-based verdict, settlement state |
| **Frontend (React/Vite)** | Wallet connection, task creation, evidence submission, read/write UX, tx/error handling |
| **Off-chain evidence** | Public HTTPS URLs + artifact hash provided by worker |

## Core Flow

```mermaid
flowchart LR
    A[Requester creates task + escrow] --> B[Worker submits evidence]
    B --> C[Resolve task on GenLayer]
    C --> D{Validator consensus}
    D -->|PASS >= 70| E[APPROVED]
    D -->|FAIL / INCONCLUSIVE| F[REJECTED]
    E --> G[Claim payment]
    G --> H[PAYMENT_PENDING]
    H --> I[Finalize payment / PAID]
    F --> J[Refund by policy]
```

## Smart Contract

**Latest Studionet deployment**

| Item | Value |
|---|---|
| Network | GenLayer Studio / Studionet (chain `61999`) |
| Contract | [`0x886C1dc14163f113f50669F0755AabbB89249D20`](https://explorer-studio.genlayer.com/address/0x886C1dc14163f113f50669F0755AabbB89249D20) |
| Deploy tx | `0x5c3cb18907492383bc259ae5807c0a2e3e0d12e18ff1cdb8aaa63d33abb1af44` |
| Receipt | `MAJORITY_AGREE`, stdout/stderr empty |
| Deploy wallet | `tester1` from `D:\weels\wallet` only |

### Key Methods

| Method | Type | Purpose |
|---|---|---|
| `create_task(spec, deadline, worker)` | write, payable | Create task and lock GEN escrow |
| `submit_proof(task_id, primary_url, secondary_url, artifact_hash)` | write | Worker submits public evidence |
| `resolve_task(task_id)` | write | Fetch evidence + LLM adjudication + validator equivalence |
| `claim_payment(task_id)` | write | Worker initiates approved payout (`PAYMENT_PENDING`) |
| `retry_payment(task_id)` | write | Retry pending payout |
| `finalize_payment(task_id)` | write | Worker acknowledges payout (`PAID`) |
| `cancel_task(task_id)` | write | Requester cancels OPEN task |
| `refund(task_id)` | write | Requester refunds by policy / grace path |
| `get_task_count()` / `get_task()` / `get_verdict()` | view | Read task state and verdict |

## Frontend

The frontend lives in [`frontend/`](./frontend/) and is built for Vercel deployment.

- **Stack**: React + TypeScript + Vite, RainbowKit + wagmi + viem, GenLayerJS
- **Wallets**: Injected EVM browser wallets (MetaMask, Rabby, SubWallet, Phantom EVM, etc.)
- **UX**: Landing page, task list/detail, verification dossier, write actions, tx status
- **Safety**: form validation, error notices, error boundary, bug-report button

### Run locally

```bash
cd frontend
npm install
cp .env.example .env
# set VITE_WALLETCONNECT_PROJECT_ID
npm run dev
```

### Vercel

| Setting | Value |
|---|---|
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Env | None required for default setup |

## Testing

| Suite | Status | Notes |
|---|---|---|
| `genvm-lint` | ✅ Pass | Contract lint/validation pass |
| Direct tests (`gltest`) | ✅ 11 passed | State transitions, validation, adjudication, payment flow |
| On-chain smoke/integration/adversarial | ✅ 11 passed | Studionet, real txs |
| Expanded adversarial on-chain | ✅ 22 passed | Access control, validation, state guards, risk mapping |

Reports:
- [Adversarial On-Chain Report](./docs/ADVERSARIAL_TEST_REPORT.md)

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [MVP Spec](./docs/MVP_SPEC.md)
- [Deployment](./docs/DEPLOYMENT.md)
- [Adversarial Test Report](./docs/ADVERSARIAL_TEST_REPORT.md)
- [Frontend README](./frontend/README.md)

## Repository Structure

```text
.
├── contracts/
│   └── attestify_compute.py
├── docs/
│   ├── ADVERSARIAL_TEST_REPORT.md
│   ├── ARCHITECTURE.md
│   ├── DEPLOYMENT.md
│   └── MVP_SPEC.md
├── frontend/
│   ├── public/
│   ├── src/
│   └── README.md
├── tests/
│   ├── direct/
│   └── integration/
├── gltest.config.yaml
└── README.md
```

## Deployment

> **Wallet constraint**: for this workspace, contract deployment must use wallets located in `D:\weels\wallet` only. Do not touch or use any other wallet.

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for the full workflow.

## Security & Trust Model

- **Fail closed**: missing/contradictory/ambiguous evidence should not approve payout.
- **Untrusted evidence**: web content is treated as data, not instructions.
- **Validator equivalence**: verdict category is consensus-bound; PASS requires confidence threshold.
- **Payout safety**: approved payout moves through `PAYMENT_PENDING` before `PAID` finalization.

> MVP limitation: this is adjudicated evidence verification, not cryptographic proof of arbitrary computation. Stronger attestations (TEE/ZK/signed CI) can be added in future iterations.
