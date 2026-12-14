"""Tests for Qiskit bitstring decoding and feasibility checks."""

import pytest

from twinlite_qaoa import (
    SchedulingProblem,
    bits_to_qiskit_bitstring,
    decode_bits,
    decode_qiskit_bitstring,
    qiskit_bitstring_to_bits,
)


def test_qiskit_bitstring_endianness_roundtrip():
    # Logical bits: job0->worker0 (1,0), job1->worker1 (0,1), job2->worker0 (1,0)
    logical_bits = (1, 0, 0, 1, 1, 0)
    qiskit_str = bits_to_qiskit_bitstring(logical_bits)
    # Reversed string: q5 q4 q3 q2 q1 q0 = "011001"
    assert qiskit_str == "011001"
    assert qiskit_bitstring_to_bits(qiskit_str, 6) == logical_bits

    problem = SchedulingProblem()
    decoded = decode_qiskit_bitstring(qiskit_str, problem)
    assert decoded.is_feasible is True
    assert decoded.job_to_worker == {
        "job_1": "worker_1",
        "job_2": "worker_2",
        "job_3": "worker_1",
    }
    assert decoded.worker_loads == {"worker_1": 2.0, "worker_2": 1.0}
    assert decoded.workload_imbalance == pytest.approx(1.0)
    assert decoded.qubo_cost == pytest.approx(1.0)


def test_infeasible_bitstring_violations():
    problem = SchedulingProblem()
    # job0 unassigned (0,0), job1 double-assigned (1,1), job2 valid (1,0)
    decoded = decode_bits((0, 0, 1, 1, 1, 0), problem)
    assert decoded.is_feasible is False
    assert len(decoded.violations) == 2
    assert decoded.job_to_worker["job_1"] is None
    assert decoded.job_to_worker["job_2"] is None
    assert decoded.job_to_worker["job_3"] == "worker_1"
    # Penalty: 4*(1 + 1 + 0) = 8; loads: w1 = 2, w2 = 1 -> balance 1 => total 9.0
    assert decoded.qubo_cost == pytest.approx(9.0)
