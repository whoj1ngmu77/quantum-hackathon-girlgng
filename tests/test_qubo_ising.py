"""Tests for QUBO formulation and QUBO-to-Ising Hamiltonian equivalence."""

import itertools
import numpy as np
import pytest

from twinlite_qaoa import SchedulingProblem, build_scheduling_qubo, qubo_to_ising


@pytest.mark.parametrize("loads", [(1.0, 1.0, 1.0), (2.0, 1.0, 1.0), (3.0, 2.0, 4.0)])
def test_qubo_and_ising_match_direct_objective_for_all_64_states(loads):
    problem = SchedulingProblem.from_loads(loads)
    qubo = build_scheduling_qubo(problem)
    ising = qubo_to_ising(qubo)

    for bits in itertools.product((0, 1), repeat=problem.num_variables):
        # Direct evaluation from mathematical formula
        assignment_penalty = 0.0
        load0 = 0.0
        load1 = 0.0
        for job_idx, w in enumerate(problem.job_loads):
            x0 = bits[problem.var_index(job_idx, 0)]
            x1 = bits[problem.var_index(job_idx, 1)]
            assignment_penalty += problem.penalty_weight * ((x0 + x1 - 1) ** 2)
            load0 += w * x0
            load1 += w * x1
        expected_cost = assignment_penalty + problem.balance_weight * ((load0 - load1) ** 2)

        assert qubo.evaluate(bits) == pytest.approx(expected_cost, abs=1e-9)
        assert ising.evaluate_binary(bits) == pytest.approx(expected_cost, abs=1e-9)


def test_sparse_pauli_op_diagonal_matches_qubo():
    problem = SchedulingProblem()
    qubo = build_scheduling_qubo(problem)
    ising = qubo_to_ising(qubo)
    pauli_op = ising.to_sparse_pauli_op(include_identity=True)
    diag = np.real(np.diag(pauli_op.to_matrix()))

    for bits in itertools.product((0, 1), repeat=problem.num_variables):
        basis_idx = sum(bit << k for k, bit in enumerate(bits))
        assert diag[basis_idx] == pytest.approx(qubo.evaluate(bits), abs=1e-9)
