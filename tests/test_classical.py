"""Tests for exact classical brute-force solver."""

import pytest

from twinlite_qaoa import SchedulingProblem, solve_exact_classical


def test_classical_solver_unit_loads():
    problem = SchedulingProblem()
    sol = solve_exact_classical(problem)

    assert sol.total_states == 64
    assert sol.feasible_states_count == 8
    assert sol.infeasible_states_count == 56
    assert sol.optimal_cost == pytest.approx(1.0)
    assert sol.optimal_imbalance == pytest.approx(1.0)
    assert len(sol.optimal_schedules) == 6
    assert all(s.is_feasible for s in sol.optimal_schedules)


def test_classical_solver_perfect_balance_loads():
    problem = SchedulingProblem.from_loads((2.0, 1.0, 1.0))
    sol = solve_exact_classical(problem)

    assert sol.total_states == 64
    assert sol.feasible_states_count == 8
    assert sol.optimal_cost == pytest.approx(0.0)
    assert sol.optimal_imbalance == pytest.approx(0.0)
    assert len(sol.optimal_schedules) == 2
    for sched in sol.optimal_schedules:
        assert sched.worker_loads["worker_1"] == pytest.approx(2.0)
        assert sched.worker_loads["worker_2"] == pytest.approx(2.0)
