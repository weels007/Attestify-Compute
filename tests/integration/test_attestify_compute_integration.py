import pytest
from gltest import get_contract_factory
from gltest.assertions import tx_execution_succeeded


@pytest.mark.integration
def test_create_and_read_task():
    factory = get_contract_factory("AttestifyCompute")
    contract = factory.deploy(args=[])

    # Create task as requester with escrow value.
    # Note: adjust value/args to match the target network SDK behavior.
    tx_receipt = contract.create_task(
        args=[
            "Run the benchmark simulation and provide a public report with output checksums.",
            4102444800,
            "0x0000000000000000000000000000000000000001",
        ]
    ).transact(value=10**18)
    assert tx_execution_succeeded(tx_receipt)

    task_count = contract.get_task_count(args=[]).call()
    assert int(task_count) >= 1

    task = contract.get_task(args=[0]).call()
    assert task["status"] in {"OPEN", "SUBMITTED", "APPROVED", "REJECTED", "PAID", "REFUNDED"}
