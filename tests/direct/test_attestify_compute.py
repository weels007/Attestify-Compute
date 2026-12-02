import json
import pytest


def _addr(a) -> str:
    if isinstance(a, (bytes, bytearray)):
        return "0x" + bytes(a).hex()
    return str(a)


def _deploy(direct_deploy):
    return direct_deploy("contracts/attestify_compute.py")


def _mock_pass_verdict(direct_vm, confidence=95):
    direct_vm.mock_web(
        r"https://evidence\.example\.com/primary.*",
        {"status": 200, "body": "Primary evidence: simulation completed successfully. Output checksum matches."},
    )
    direct_vm.mock_web(
        r"https://evidence\.example\.com/secondary.*",
        {"status": 200, "body": "Secondary evidence: logs show deterministic run and expected metrics."},
    )
    direct_vm.mock_llm(
        r".*impartial adjudicator.*",
        json.dumps(
            {
                "verdict": "PASS",
                "confidence": confidence,
                "reason_code": "EVIDENCE_MATCHES_SPEC",
                "summary": "Evidence clearly satisfies the task specification.",
            }
        ),
    )


def test_create_task_and_get_task(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18

    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    task = contract.get_task(task_id)
    assert task["id"] == int(task_id)
    assert task["requester"].lower() == _addr(direct_alice).lower()
    assert task["worker"].lower() == _addr(direct_bob).lower()
    assert task["status"] == "OPEN"
    assert task["verdict"] == "PENDING"
    assert task["reward"] == 10**18
    assert contract.get_task_count() == 1


def test_submit_proof_by_worker(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    direct_vm.sender = direct_bob
    direct_vm.value = 0
    contract.submit_proof(
        task_id,
        "https://evidence.example.com/primary/report",
        "https://evidence.example.com/secondary/logs",
        "sha256:abcdef1234567890abcdef1234567890",
    )

    task = contract.get_task(task_id)
    assert task["status"] == "SUBMITTED"
    assert task["primary_url"] == "https://evidence.example.com/primary/report"
    assert task["secondary_url"] == "https://evidence.example.com/secondary/logs"
    assert task["attempts"] == 1


def test_only_worker_can_submit(direct_vm, direct_deploy, direct_alice, direct_bob, direct_charlie):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    direct_vm.sender = direct_charlie
    with direct_vm.expect_revert("Only assigned worker can submit proof"):
        contract.submit_proof(
            task_id,
            "https://evidence.example.com/primary/report",
            "https://evidence.example.com/secondary/logs",
            "sha256:abcdef1234567890abcdef1234567890",
        )


def test_resolve_task_pass(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    direct_vm.sender = direct_bob
    direct_vm.value = 0
    contract.submit_proof(
        task_id,
        "https://evidence.example.com/primary/report",
        "https://evidence.example.com/secondary/logs",
        "sha256:abcdef1234567890abcdef1234567890",
    )

    _mock_pass_verdict(direct_vm, confidence=95)
    result = contract.resolve_task(task_id)

    assert result["verdict"] == "PASS"
    assert result["confidence"] == 95
    task = contract.get_task(task_id)
    assert task["status"] == "APPROVED"
    assert task["verdict"] == "PASS"


def test_low_confidence_pass_is_rejected(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    direct_vm.sender = direct_bob
    direct_vm.value = 0
    contract.submit_proof(
        task_id,
        "https://evidence.example.com/primary/report",
        "https://evidence.example.com/secondary/logs",
        "sha256:abcdef1234567890abcdef1234567890",
    )

    _mock_pass_verdict(direct_vm, confidence=40)
    result = contract.resolve_task(task_id)

    assert result["verdict"] == "PASS"
    task = contract.get_task(task_id)
    assert task["status"] == "REJECTED"


def test_refund_rejected_task_by_requester(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    direct_vm.sender = direct_bob
    direct_vm.value = 0
    contract.submit_proof(
        task_id,
        "https://evidence.example.com/primary/report",
        "https://evidence.example.com/secondary/logs",
        "sha256:abcdef1234567890abcdef1234567890",
    )
    _mock_pass_verdict(direct_vm, confidence=40)
    contract.resolve_task(task_id)

    direct_vm.sender = direct_alice
    contract.refund(task_id)
    task = contract.get_task(task_id)
    assert task["status"] == "REFUNDED"
    assert task["reward"] == 0

def test_https_only_url_required(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("primary_url must be an HTTPS URL"):
        contract.submit_proof(
            task_id,
            "http://evidence.example.com/primary/report",
            "https://evidence.example.com/secondary/logs",
            "sha256:abcdef1234567890abcdef1234567890",
        )


def test_localhost_url_rejected(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("primary_url must be a public URL"):
        contract.submit_proof(
            task_id,
            "https://localhost/report",
            "https://evidence.example.com/secondary/logs",
            "sha256:abcdef1234567890abcdef1234567890",
        )

def test_cancel_open_task_by_requester(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    contract.cancel_task(task_id)
    task = contract.get_task(task_id)
    assert task["status"] == "CANCELLED"
    assert task["reward"] == 0

def test_refund_submitted_after_grace_period(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    # deadline in near future
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        2000000000,
        _addr(direct_bob),
    )

    direct_vm.sender = direct_bob
    direct_vm.value = 0
    contract.submit_proof(
        task_id,
        "https://evidence.example.com/primary/report",
        "https://evidence.example.com/secondary/logs",
        "sha256:abcdef1234567890abcdef1234567890",
    )

    # Move time past deadline + 24h grace
    direct_vm.warp("2033-06-01T00:00:00Z")
    direct_vm.sender = direct_alice
    contract.refund(task_id)
    task = contract.get_task(task_id)
    assert task["status"] == "REFUNDED"
    assert task["reward"] == 0


def test_claim_sets_payment_pending_and_finalize_pays(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = _deploy(direct_deploy)
    direct_vm.sender = direct_alice
    direct_vm.value = 10**18
    task_id = contract.create_task(
        "Run the benchmark simulation and provide a public report with output checksums.",
        4102444800,
        _addr(direct_bob),
    )

    direct_vm.sender = direct_bob
    direct_vm.value = 0
    contract.submit_proof(
        task_id,
        "https://evidence.example.com/primary/report",
        "https://evidence.example.com/secondary/logs",
        "sha256:abcdef1234567890abcdef1234567890",
    )
    _mock_pass_verdict(direct_vm, confidence=95)
    contract.resolve_task(task_id)

    contract.claim_payment(task_id)
    task = contract.get_task(task_id)
    assert task["status"] == "PAYMENT_PENDING"
    assert task["reward"] == 10**18

    contract.finalize_payment(task_id)
    task = contract.get_task(task_id)
    assert task["status"] == "PAID"
    assert task["reward"] == 0
