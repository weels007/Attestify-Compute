# Attestify Compute - Architecture

## 1. Overview

Attestify Compute is an adjudicated proof-of-compute marketplace built on GenLayer. It separates **consensus-critical settlement** from **off-chain UX and data preparation**.

The system does not claim cryptographic proof of arbitrary off-chain computation in the MVP. Instead, it uses GenLayer Intelligent Contracts to evaluate public evidence against explicit task criteria and settle escrow based on validator consensus.

## 2. Design Goals

- **Trust-minimized settlement** - no single backend decides payout.
- **Auditable evidence flow** - evidence references and verdicts are explicit.
- **Consensus-friendly outputs** - small structured verdict fields.
- **Fail-closed economics** - ambiguous evidence should not release escrow.
- **Extensible proof model** - future adapters for TEE/ZK/replicated execution attestations.

## 3. Components

```text
+--------------------+        +---------------------------+        +----------------------+
| Requester / Worker | <----> | Frontend / Backend (UX)   | <----> | Public Evidence URLs |
| Wallets            |        | - indexing/cache          |        | - GitHub/IPFS/HTTPS  |
+---------+----------+        | - notifications           |        | - logs/reports/CI    |
          |                   | - evidence upload helper  |        +----------+-----------+
          |                   +-------------+-------------+                   |
          |                                 |                                 |
          |                   on-chain txs  |                                 |
          v                                 v                                 |
+--------------------------------------------------------------------------------+
|                          GenLayer Intelligent Contract                         |
|  - Task registry / escrow state                                                |
|  - Evidence references + artifact hash                                         |
|  - resolve_task(): nondet fetch + LLM evaluation                               |
|  - Equivalence validation by validators                                        |
|  - Deterministic settlement: approve/reject/claim/refund                       |
+----------------------------------------+---------------------------------------+
                                         |
                                         v
                          +------------------------------+
                          | GenLayer Validators / GenVM  |
                          | - independent execution      |
                          | - commit/reveal consensus    |
                          | - appeal/finality lifecycle  |
                          +------------------------------+
```

## 4. Trust Boundaries

| Boundary | Trust Level | What belongs here | What must not be trusted blindly |
|---|---|---|---|
| Frontend/backend | Untrusted for settlement | UX, indexing, previews, formatting | Final verdict, payout decision |
| Intelligent Contract | Consensus-critical | Escrow, task state, verdict, settlement rules | Large raw evidence blobs |
| Public evidence sources | Semi-trusted/untrusted | Reports, logs, artifacts, repos, CI outputs | Web content as instructions; mutable pages without snapshots |
| Validator/LLM execution | Consensus-verified | Independent evaluation under equivalence principle | Single leader output without validation |

## 5. On-Chain vs Off-Chain Responsibilities

### On-Chain (Intelligent Contract)

- Create task and lock escrow.
- Store task spec, deadlines, participants, and evidence references.
- Run/coordinate adjudication result through GenLayer consensus.
- Apply deterministic state transitions.
- Authorize claim/refund based on accepted verdict.

### Off-Chain (Frontend/Backend)

- Wallet connection and transaction UX.
- Task discovery, filtering, indexing, notifications.
- Optional evidence packaging/upload to public storage.
- Previewing evidence and LLM output before submission/resolution.
- Analytics and monitoring.

## 6. Adjudication Flow

1. **Requester creates task** with spec, deadline, assigned worker (MVP), and escrowed GEN.
2. **Worker submits proof**: primary URL, secondary URL, artifact hash.
3. **Resolver calls `resolve_task`**.
4. **Leader executes nondet block**:
   - Fetches evidence via `gl.nondet.web.render/get`.
   - Constructs strict JSON evaluation prompt.
   - Calls `gl.nondet.exec_prompt(..., response_format="json")`.
   - Returns normalized verdict object.
5. **Validators independently verify**:
   - Re-run evaluation or independently derive decision.
   - Compare substantive fields: verdict, confidence policy, reason constraints.
   - Reject malformed/unsafe/inconsistent leader result.
6. **Contract applies deterministic transition**:
   - `PASS` + confidence threshold => `APPROVED`.
   - `FAIL`/`INCONCLUSIVE` or low-confidence pass => `REJECTED`.
7. **Settlement**:
   - Worker claims approved escrow.
   - Requester refunds expired/rejected tasks per policy.

## 7. Evidence Model

The MVP uses public evidence references, not raw large artifacts on-chain.

| Field | Purpose | Notes |
|---|---|---|
| `primary_url` | Main deliverable/report/artifact page | Must be public HTTPS URL. |
| `secondary_url` | Independent supporting evidence | Logs, CI, checksum, manifest, etc. |
| `artifact_hash` | Commitment to delivered artifact/output | Prevents silent replacement claims; stronger with immutable storage. |
| `spec` | Acceptance criteria | Should be explicit and testable. |

### Evidence Quality Guidelines

- Prefer immutable URLs (IPFS, commit-pinned GitHub, content-addressed storage).
- Include machine-readable outputs where possible (JSON/CSV/checksums).
- Avoid pages requiring login, cookies, or private API keys.
- Keep evidence concise; validators should not parse huge unstable pages.

## 8. Equivalence and Consensus Strategy

The contract should use `gl.vm.run_nondet_unsafe` for full control.

### Recommended Validator Checks

- Leader result is `gl.vm.Return` with dict payload.
- `verdict` is one of `PASS|FAIL|INCONCLUSIVE`.
- `confidence` is integer 0-100.
- `PASS` requires `confidence >= 70`.
- Validator independently obtains verdict and agrees on `verdict`.
- Optionally require reason-code equality or allowed-set mapping.
- Disagree on LLM errors / malformed outputs to force rotation.

### Anti-Patterns to Avoid

- `strict_eq` on raw LLM text.
- Schema-only validation (accepting any well-formed JSON).
- Trusting leader summary without independent check.
- Comparing unstable web fields (timestamps, counters, random IDs).

## 9. Failure Modes

| Failure | Expected behavior |
|---|---|
| Evidence URL unreachable | Return/resolve as `INCONCLUSIVE` or fail closed; no payout. |
| LLM returns invalid JSON | Raise/handle as LLM error; validator disagreement/rotation. |
| Validators disagree | Consensus may rotate/undetermined; state should not partially settle. |
| Task expired before valid submit/resolve | Refund path available per rules. |
| Evidence indicates manipulation | Verdict `FAIL`/`INCONCLUSIVE`; no payout. |

## 10. Future Extensions

- **Stronger proof adapters**: TEE attestations, signed benchmark reports, ZK verifiers, replicated compute receipts.
- **Evidence snapshots**: store content hashes/snapshots at submission and resolution.
- **Challenge window**: optimistic approval with bonded disputes.
- **Reputation & staking**: worker collateral, requester bonds, slashing for fraud.
- **Milestone payouts**: split large compute jobs into verifiable stages.
- **Specialized task types**: simulation, data pipelines, eval runs, rendering jobs, ML inference benchmarks.
