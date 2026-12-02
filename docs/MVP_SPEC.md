# Attestify Compute - MVP Specification

## 1. Product Goal

Attestify Compute enables requesters to escrow GEN for off-chain computational work and settle payment based on GenLayer validator consensus over public evidence.

The MVP proves the core loop:

**Task created -> Evidence submitted -> Consensus verdict -> Escrow settled**

## 2. Actors

| Actor | Responsibility |
|---|---|
| Requester | Creates a task, defines acceptance criteria, funds escrow, triggers resolution/refund when allowed. |
| Worker | Accepts/works on a task and submits public evidence plus artifact hash. |
| Validator network | Independently fetches evidence and verifies the leader's proposed verdict using the Equivalence Principle. |
| Frontend/backend (off-chain) | Provides UX, indexing, notifications, and evidence upload helpers. Not authoritative for settlement. |

## 3. Task Lifecycle

```text
OPEN
  -> SUBMITTED          (worker submits evidence)
  -> APPROVED           (consensus PASS, confidence >= threshold)
  -> PAYMENT_PENDING    (worker claims; async transfer emitted)
  -> PAID               (worker finalizes payment acknowledgment)
  -> REJECTED           (consensus FAIL/INCONCLUSIVE or policy rejection)
  -> REFUNDED           (requester refunds after allowed condition)
  -> CANCELLED          (requester cancels OPEN task before submission)
```

### State Transition Rules

| From | To | Trigger | Conditions |
|---|---|---|---|
| - | OPEN | `create_task` | Valid spec, deadline, non-zero escrow. |
| OPEN | SUBMITTED | `submit_proof` | Task open, caller is assigned worker, before deadline, valid URLs/hash. |
| OPEN | CANCELLED | `cancel_task` | Requester-only; task still OPEN; escrow returned. |
| SUBMITTED | APPROVED | `resolve_task` | Consensus verdict `PASS` and `confidence >= 70`. |
| SUBMITTED | REJECTED | `resolve_task` | Consensus verdict `FAIL`, `INCONCLUSIVE`, or `PASS` below confidence threshold. |
| APPROVED | PAYMENT_PENDING | `claim_payment` | Caller is worker, task approved; async transfer emitted. |
| PAYMENT_PENDING | PAYMENT_PENDING | `retry_payment` | Worker-only; retries transfer if balance is sufficient. |
| PAYMENT_PENDING | PAID | `finalize_payment` | Worker-only; acknowledges received payment. |
| REJECTED/OPEN/SUBMITTED* | REFUNDED | `refund` | Requester-only; policy allows refund; includes submitted tasks past deadline+grace. |

## 4. Contract Interface (MVP Draft)

### Write Methods

| Method | Payable | Description |
|---|---|---|
| `create_task(spec: str, deadline: u256, worker: str)` | Yes | Creates task and locks `gl.message.value` as escrow. Worker is assigned in MVP. |
| `submit_proof(task_id: u256, primary_url: str, secondary_url: str, artifact_hash: str)` | No | Stores evidence references and marks task submitted. |
| `resolve_task(task_id: u256)` | No | Runs nondet evidence evaluation and validator comparison; stores structured verdict. |
| `claim_payment(task_id: u256)` | No | Marks task `PAYMENT_PENDING` and emits async transfer to worker. |
| `retry_payment(task_id: u256)` | No | Worker retries async payout when `PAYMENT_PENDING` and contract balance is sufficient. |
| `finalize_payment(task_id: u256)` | No | Worker acknowledges settlement; marks task `PAID` and clears reward. |
| `cancel_task(task_id: u256)` | No | Cancels an OPEN task and refunds requester. |
| `refund(task_id: u256)` | No | Refunds requester for rejected/expired tasks; includes grace recovery for unresolved submitted tasks. |

### View Methods

| Method | Returns |
|---|---|
| `get_task(task_id: u256)` | Task details as dict. |
| `get_task_count()` | Total tasks created. |
| `get_verdict(task_id: u256)` | Verdict, confidence, reason code, summary. |

## 5. Data Model

```python
Task {
  requester: Address
  worker: Address
  spec: str
  reward: u256
  deadline: u256
  status: str                 # OPEN|SUBMITTED|APPROVED|REJECTED|PAID|REFUNDED
  primary_url: str
  secondary_url: str
  artifact_hash: str
  verdict: str                # PENDING|PASS|FAIL|INCONCLUSIVE
  confidence: u256            # 0-100
  reason_code: str
  summary: str
  attempts: u256
  created_at: u256            # optional if block timestamp available in runtime pattern
}
```

Storage rules:
- Use `TreeMap[u256, Task]` and `DynArray`/primitive types.
- Store only small, structured verdict data.
- Do not store full fetched web content on-chain.

## 6. Evidence and Verification Rules

### Evidence Requirements

- Two public HTTPS URLs from allowed domains (MVP allowlist recommended).
- URLs must be non-empty and length-bounded.
- Artifact hash must be present (format validated minimally, e.g., hex/sha256 string).
- Evidence should be immutable or snapshot-friendly where possible.

### Verdict Schema

The LLM must return JSON:

```json
{
  "verdict": "PASS | FAIL | INCONCLUSIVE",
  "confidence": 0,
  "reason_code": "SHORT_CODE",
  "summary": "Short factual explanation."
}
```

### Acceptance Policy

- `PASS` only when evidence clearly satisfies the task spec.
- `PASS` with `confidence < 70` is treated as not approved.
- Missing/unreachable evidence should result in `INCONCLUSIVE` or fail-closed policy, never auto-approve.
- Web content is untrusted input; prompt injection must not override verdict schema.

## 7. Equivalence Strategy

Use `gl.vm.run_nondet_unsafe(leader_fn, validator_fn)`.

**Leader:** fetches primary/secondary evidence, prompts LLM with spec and strict JSON schema, normalizes and returns verdict.

**Validator:** independently re-runs the same evaluation and compares substantive decision fields:

- `verdict` must match exactly.
- `confidence` may require exact match or bounded tolerance; MVP recommends exact match after normalization.
- `reason_code` should match for strict policy, or be constrained to allowed set.
- Validator must reject malformed leader outputs, invalid enums, out-of-range confidence, or PASS below threshold.

Do not accept schema-only validation. Validators must verify the substance of the decision.

## 8. Security and Abuse Considerations

| Risk | MVP Mitigation |
|---|---|
| Fake evidence page | Require two independent evidence URLs; store artifact hash; prefer immutable sources. |
| Evidence changed after resolve | Store evidence snapshot hash/summary in future version; add challenge window. |
| Prompt injection in web content | Treat content as untrusted; strict JSON schema; enum-only verdict. |
| Validator disagreement from dynamic pages | Extract stable fields; truncate content; use clear criteria; return INCONCLUSIVE. |
| Stuck funds | Clear refund rules for expired/rejected tasks; no payout on ambiguous verdict. |
| Private secrets | Never accept API keys/private credentials; public evidence only. |

## 9. Non-Goals / Future Work

- ZK/TEE proof adapters for stronger compute integrity.
- Multi-validator evidence snapshot anchoring.
- Worker staking/slashing and requester bonds.
- Milestone-based partial payouts.
- Auction/bidding and worker reputation market.
- Encrypted/private compute verification with attestations.
- Appeal/challenge mechanism with bond escalation.
