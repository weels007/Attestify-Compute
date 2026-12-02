# Tests

This directory is reserved for Attestify Compute test suites.

## Recommended Test Layers

### 1. Lint / Static Checks

```bash
genvm-lint check contracts/attestify_compute.py
```

### 2. Direct Tests

Use GenLayer direct-mode tests for fast validation of deterministic logic:

- Task creation validation
- State transitions
- Deadline and permission checks
- Verdict normalization rules
- Claim/refund guards

### 3. Integration / Studio Tests

Use GenLayer Studio or integration tests for consensus-sensitive flows:

- Evidence fetch + LLM evaluation
- Validator agreement/disagreement behavior
- PASS/FAIL/INCONCLUSIVE resolution
- Escrow settlement after accepted verdict

## MVP Test Cases to Add

- Create task with valid escrow and invalid inputs.
- Submit proof only by assigned worker before deadline.
- Resolve task returns structured verdict.
- PASS below confidence threshold does not approve payout.
- Rejected/expired task can be refunded by requester.
- Approved task can be claimed once by worker.
- Unreachable evidence does not result in payout.
