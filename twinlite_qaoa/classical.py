"""Exact classical brute-force solver for TwinLite scheduling QUBO."""

from __future__ import annotations

import itertools
import time
from dataclasses import dataclass

from .decoder import DecodedSchedule, decode_bits
from .problem import SchedulingProblem
from .qubo import QuboModel, build_scheduling_qubo


@dataclass(frozen=True)
class ClassicalSolution:
    """Exact exhaustive-search baseline across all 2^n binary states."""

    total_states: int
    feasible_states_count: int
    infeasible_states_count: int
    optimal_cost: float
    optimal_imbalance: float
    optimal_schedules: tuple[DecodedSchedule, ...]
    all_feasible_schedules: tuple[DecodedSchedule, ...]
    runtime_seconds: float

    @property
    def representative_schedule(self) -> DecodedSchedule:
        return self.optimal_schedules[0]

    def to_dict(self) -> dict:
        return {
            "method": "exact_brute_force",
            "total_states": self.total_states,
            "feasible_states_count": self.feasible_states_count,
            "infeasible_states_count": self.infeasible_states_count,
            "optimal_cost": float(self.optimal_cost),
            "optimal_imbalance": float(self.optimal_imbalance),
            "optimal_schedules_count": len(self.optimal_schedules),
            "optimal_bitstrings_qiskit": [s.qiskit_bitstring for s in self.optimal_schedules],
            "optimal_bitstrings_logical": [s.logical_bitstring for s in self.optimal_schedules],
            "representative_schedule": self.representative_schedule.to_dict(),
            "optimal_schedules": [s.to_dict() for s in self.optimal_schedules],
            "runtime_seconds": float(self.runtime_seconds),
        }


def solve_exact_classical(
    problem: SchedulingProblem,
    qubo: QuboModel | None = None,
) -> ClassicalSolution:
    """Exhaustively evaluate all 2^n states to find exact classical ground truth."""
    start = time.perf_counter()
    active_qubo = qubo if qubo is not None else build_scheduling_qubo(problem)

    all_decoded: list[DecodedSchedule] = []
    for bits in itertools.product((0, 1), repeat=problem.num_variables):
        all_decoded.append(decode_bits(bits, problem, qubo=active_qubo))

    feasible = [s for s in all_decoded if s.is_feasible]
    if not feasible:
        raise RuntimeError("No feasible schedules exist for the given problem.")

    # Check global minimum across ALL states (including infeasible) as a sanity check
    min_all_cost = min(s.qubo_cost for s in all_decoded)
    min_feasible_cost = min(s.qubo_cost for s in feasible)

    tol = 1e-9
    if min_all_cost + tol < min_feasible_cost:
        raise ValueError(
            f"Penalty weight {problem.penalty_weight} is too small: an infeasible state "
            f"has cost {min_all_cost:.4f} < best feasible cost {min_feasible_cost:.4f}."
        )

    optimal = tuple(
        sorted(
            (s for s in feasible if abs(s.qubo_cost - min_feasible_cost) <= tol),
            key=lambda s: s.logical_bitstring,
        )
    )
    feasible_sorted = tuple(
        sorted(feasible, key=lambda s: (s.qubo_cost, s.logical_bitstring))
    )
    elapsed = time.perf_counter() - start

    return ClassicalSolution(
        total_states=len(all_decoded),
        feasible_states_count=len(feasible),
        infeasible_states_count=len(all_decoded) - len(feasible),
        optimal_cost=float(min_feasible_cost),
        optimal_imbalance=float(optimal[0].workload_imbalance),
        optimal_schedules=optimal,
        all_feasible_schedules=feasible_sorted,
        runtime_seconds=float(elapsed),
    )
