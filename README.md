# Attestify Compute

**Verifiable off-chain compute, attested and settled on GenLayer.**

Attestify Compute is a decentralized marketplace where requesters post compute tasks, workers submit verifiable evidence of off-chain computational work, and GenLayer Intelligent Contracts adjudicate the result through validator consensus before settling escrow.

> **MVP positioning:** This project uses GenLayer as an *adjudicated proof-of-compute* layer, not a cryptographic ZK proof system. Validators independently evaluate public evidence against task acceptance criteria and reach consensus on settlement.

## Why GenLayer

Traditional smart contracts cannot reliably judge whether off-chain work (simulation runs, data processing jobs, model-evaluation reports, benchmark outputs) actually satisfies a human-readable specification. GenLayer Intelligent Contracts can:

- Fetch public evidence from the web inside non-deterministic blocks.
- Use LLMs to evaluate evidence against explicit acceptance criteria.
- Apply the Equivalence Principle so validators independently verify the leader's proposed verdict.
- Settle on-chain escrow based on the accepted consensus outcome.

## MVP Scope

The MVP focuses on a narrow, auditable flow:

1. **Create Task** - A requester creates a compute task with a specification, deadline, and GEN escrow.
2. **Submit Proof** - A worker submits public evidence URLs and an artifact hash.
3. **Resolve Task** - The Intelligent Contract fetches evidence, evaluates it with an LLM, and validators independently verify the verdict.
4. **Settle** - Approved work can be claimed by the worker; expired or rejected work can be refunded, and OPEN tasks can be cancelled by the requester according to policy.

### In Scope (MVP)

- Single-requester / single-worker task escrow.
- Public evidence URLs (HTTPS) and worker-committed artifact hash.
- Structured verdict: `PASS`, `FAIL`, or `INCONCLUSIVE`.
- Confidence threshold for approval.
- Basic attempt limits and deadline checks.
- Deterministic state transitions for escrow settlement.

### Out of Scope (MVP)

- Cryptographic proof of arbitrary computation (ZK/TEE full verification).
- Private data submission or secret API keys on-chain.
- Re-running heavy training/simulation workloads inside GenVM.
- Complex dispute DAO/court system.
- Multi-worker bidding/auction mechanics.
- Cross-chain settlement.

## Repository Structure

```text
.
├── contracts/
│   └── attestify_compute.py      # MVP Intelligent Contract draft
├── docs/
│   ├── ARCHITECTURE.md           # System architecture and trust boundaries
│   ├── MVP_SPEC.md               # Product and contract specification
│   └── DEPLOYMENT.md             # Deployment workflow and wallet constraint
├── tests/
│   └── README.md                 # Test strategy placeholders
└── README.md
```

## Core Flow

```text
Requester                    Worker                     GenLayer Contract / Validators
    |                           |                                      |
    |-- create_task(spec, escrow) ------------------------------------->|
    |                           |                                      |-- lock escrow
    |                           |-- submit_proof(urls, hash) --------->|
    |                           |                                      |-- store evidence refs
    |-- resolve_task(task_id) ----------------------------------------->|
    |                           |                                      |-- fetch evidence
    |                           |                                      |-- LLM evaluate spec
    |                           |                                      |-- validators verify
    |                           |                                      |-- PASS/FAIL/INCONCLUSIVE
    |                           |<----------- claim_payment() ---------| (if approved)
    |<-------------------------- refund() ------------------------------| (if rejected/expired)
```

## Evidence Model

A worker proof should be public and independently auditable. The MVP expects:

- **Primary evidence URL** - e.g., report, repository, notebook, benchmark output, simulation artifact page.
- **Secondary evidence URL** - e.g., logs, CI run, dataset manifest, output checksum page.
- **Artifact hash** - worker-committed hash of the deliverable package/output.

The contract treats web content as untrusted input. Validators must verify the substance of the result, not only JSON formatting.

## Design Principles

- **Consensus-critical logic on-chain** - task state, verdict, and escrow settlement.
- **UX off-chain** - indexing, previews, notifications, and user management.
- **Structured decisions** - small, comparable verdict fields to improve consensus reliability.
- **Fail closed** - unavailable/contradictory evidence should not approve payout.
- **Explicit trust model** - adjudicated evidence verification, with room for stronger attestations later.

## Deployment Constraint

For this workspace, contract deployment must use wallets located in:

```text
D:\weels\wallet
```

Do not touch or use any wallet outside that folder. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Frontend

A glossy React/Vite frontend is available in `frontend/`.

- Landing page, task navigation, read/write contract interactions
- RainbowKit + wagmi for EVM wallet connections (69+ wallets via WalletConnect/RainbowKit)
- GenLayerJS for Studionet read/write, fee estimation, finalization checks
- Error notices, error boundary, and bug report button

See [`frontend/README.md`](./frontend/README.md) for setup.

## Status

This repository contains the MVP design, an improved Intelligent Contract draft, direct tests, a verified Studionet deployment, and a frontend MVP.

- `genvm-lint`: passing
- Direct tests: `11 passed`
- Latest deployment (Studionet, wallet from `D:\weels\wallet` only): 
  - Tx: `0x5c3cb18907492383bc259ae5807c0a2e3e0d12e18ff1cdb8aaa63d33abb1af44`
  - Contract: `0x886C1dc14163f113f50669F0755AabbB89249D20`
  - Receipt stdout/stderr: empty

Before production use, run integration tests on Studio/testnet, review runtime/runner compatibility, and confirm receipt execution results for every deployment.
