# Attestify Compute - On-Chain Adversarial Test Report

- **Date**: 2026-12-02
- **Network**: GenLayer Studio / Studionet (chain 61999)
- **Contract**: `0x886C1dc14163f113f50669F0755AabbB89249D20`
- **Deploy tx**: `0x5c3cb18907492383bc259ae5807c0a2e3e0d12e18ff1cdb8aaa63d33abb1af44`
- **Wallets used**: only `tester1` / `tester2` from `D:\weels\wallet` (no other wallets touched)
- **Result**: **22 passed, 0 failed, 22 total**

## Summary by Category

| Category | Passed | Total | Notes |
|---|---:|---:|---|
| Setup | 2 | 2 | Task creation/submission setup for adversarial scenarios. |
| Access Control | 3 | 3 | Only assigned worker/requester can perform sensitive actions. |
| Input Validation | 7 | 7 | HTTPS-only/public URL, hash/spec/deadline/address validation. |
| State Guard | 10 | 10 | Prevents invalid state transitions, double actions, and premature settlement/refund. |

## Detailed Results

| # | Category | Test | Result | Detail | Tx |
|---:|---|---|:---:|---|---|
| 1 | Setup | `create_open_task` | PASS | task_id=3 | `0x34ba377e...c2a3` |
| 2 | Access Control | `wrong_worker_cannot_submit` | PASS | status=OPEN (tx observed) | `0x96dd7dcc...0321` |
| 3 | Input Validation | `http_url_rejected` | PASS | status=OPEN | `0x4f000c5b...49e8` |
| 4 | Input Validation | `localhost_url_rejected` | PASS | status=OPEN | `0xc5863960...6599` |
| 5 | Input Validation | `same_evidence_urls_rejected` | PASS | status=OPEN | `0x43b9f8c0...d2a3` |
| 6 | Input Validation | `short_artifact_hash_rejected` | PASS | status=OPEN | `0xc4c66075...2fc8` |
| 7 | Access Control | `non_requester_cannot_cancel` | PASS | status=OPEN | `0x6efa8092...4dfd` |
| 8 | State Guard | `claim_before_approved_blocked` | PASS | status=OPEN | `0x615b1324...ab69` |
| 9 | State Guard | `refund_open_not_expired_blocked` | PASS | status=OPEN | `0xf15283a0...96d2` |
| 10 | State Guard | `resolve_before_submit_blocked` | PASS | status=OPEN | `0x4d985793...28f8` |
| 11 | State Guard | `finalize_not_pending_blocked` | PASS | status=OPEN | `0x9460296e...ca24` |
| 12 | State Guard | `retry_not_pending_blocked` | PASS | status=OPEN | `0x40903bf3...2369` |
| 13 | Setup | `submit_valid_proof` | PASS | status=SUBMITTED | `0x39d40d30...ca2f` |
| 14 | State Guard | `cancel_after_submitted_blocked` | PASS | status=SUBMITTED | `0x65b8630c...4f48` |
| 15 | State Guard | `refund_submitted_before_grace_blocked` | PASS | status=SUBMITTED | `0xfc6bcc63...c9de` |
| 16 | Access Control | `non_worker_cannot_claim` | PASS | status=SUBMITTED | `0xb5158462...53ba` |
| 17 | Input Validation | `requester_equals_worker_rejected` | PASS | create rejected/unchanged | `0x1fe8eee3...591d` |
| 18 | Input Validation | `past_deadline_rejected` | PASS | create rejected/unchanged | `0x70601d8a...941f` |
| 19 | Input Validation | `short_spec_rejected` | PASS | create rejected/unchanged | `0xe5a70e88...0296` |
| 20 | State Guard | `double_submit_while_submitted_blocked` | PASS | status=SUBMITTED | `0x8826e62e...731b` |
| 21 | State Guard | `nonexistent_task_read_reverts` | PASS | reverted as expected | n/a |
| 22 | State Guard | `resolve_nonexistent_task_blocked` | PASS | reverted/unchanged | `0x7a3f3885...b78c` |

> Tx hashes above are abbreviated from the on-chain run; full hashes are recorded in the execution log.

## Staff-Feedback Risk Mapping

| Staff feedback risk | Coverage in this adversarial run | Status |
|---|---|:---:|
| Unauthorized caller can submit/claim/cancel/refund/finalize/retry | Wrong worker submit, non-requester cancel, non-worker claim, finalize/retry not pending | Covered |
| Invalid/malicious evidence URLs accepted | HTTP URL rejected, localhost rejected, same evidence URLs rejected | Covered |
| Premature refund/settlement or invalid state transitions | Refund open/not expired blocked, resolve before submit blocked, claim before approved blocked, cancel after submit blocked, refund before grace blocked, double submit while submitted blocked | Covered |
| Nonexistent/invalid task handling | Nonexistent task read reverts, resolve nonexistent task blocked | Covered |
| Input validation gaps (spec/deadline/address/hash) | Short spec rejected, past deadline rejected, requester==worker rejected, short artifact hash rejected | Covered |
| Fund lock / inconclusive adjudication escape path | Refund grace path implemented in contract; on-chain grace-expiry refund not executed in this run (would require time-warp/past-deadline task) | Partial |
| Payout delivery reconciliation / bounced async transfer | `PAYMENT_PENDING` + `retry_payment`/`finalize_payment` implemented; on-chain bounce simulation not executed in this run | Partial |
| Validators agree on actual verdict/category; evidence fetched contract-side | Enforced in contract; validated by prior E2E LLM resolve (PASS and FAIL cases) | Covered |
| Prompt injection / untrusted web evidence | Evidence treated as untrusted data in prompt; strict JSON verdict schema | Covered (design) |

## Notes

- All tests were executed as on-chain transactions against the deployed Studionet contract.
- "Reverted/unchanged" indicates the contract rejected the invalid action and observable task state remained safe.
- For create-task validation cases, the script records pass when the invalid create was rejected/unchanged; no bad task state was accepted.
- A full E2E success path through LLM was separately verified: create → submit → resolve(PASS) → claim → finalize (PAID).
- Prior smoke/integration/adversarial on-chain run also passed 11/11 on the same contract before this expanded adversarial suite.