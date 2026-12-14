"""Feasibility, optimality gap, and classical-vs-QAOA comparison metrics."""

from __future__ import annotations

from dataclasses import dataclass

from .classical import ClassicalSolution
from .qaoa import QaoaRunResult


@dataclass(frozen=True)
class ComparisonMetrics:
    """Comparison between exact classical ground truth and QAOA Aer measurements."""

    total_shots: int
    feasible_shots: int
    infeasible_shots: int
    feasibility_rate: float
    infeasibility_rate: float
    optimal_sample_shots: int
    optimal_sample_probability: float
    classical_optimal_cost: float
    classical_optimal_imbalance: float
    best_valid_qaoa_cost: float | None
    best_valid_qaoa_imbalance: float | None
    best_valid_qaoa_schedule: dict | None
    most_frequent_qaoa_schedule: dict
    most_frequent_is_feasible: bool
    most_frequent_is_optimal: bool
    sampled_mean_cost: float
    sampled_valid_mean_cost: float | None
    best_valid_absolute_gap: float | None
    best_valid_relative_gap: float | None
    mean_cost_absolute_gap: float
    mean_valid_cost_absolute_gap: float | None
    mean_valid_cost_relative_gap: float | None
    classical_optima_discovered_count: int
    classical_optima_total_count: int
    all_classical_optima_sampled: bool

    def to_dict(self) -> dict:
        return {
            "total_shots": self.total_shots,
            "feasible_shots": self.feasible_shots,
            "infeasible_shots": self.infeasible_shots,
            "feasibility_rate": float(self.feasibility_rate),
            "infeasibility_rate": float(self.infeasibility_rate),
            "optimal_sample_shots": self.optimal_sample_shots,
            "optimal_sample_probability": float(self.optimal_sample_probability),
            "classical_optimal_cost": float(self.classical_optimal_cost),
            "classical_optimal_imbalance": float(self.classical_optimal_imbalance),
            "best_valid_qaoa_cost": (
                float(self.best_valid_qaoa_cost)
                if self.best_valid_qaoa_cost is not None
                else None
            ),
            "best_valid_qaoa_imbalance": (
                float(self.best_valid_qaoa_imbalance)
                if self.best_valid_qaoa_imbalance is not None
                else None
            ),
            "best_valid_qaoa_schedule": self.best_valid_qaoa_schedule,
            "most_frequent_qaoa_schedule": self.most_frequent_qaoa_schedule,
            "most_frequent_is_feasible": self.most_frequent_is_feasible,
            "most_frequent_is_optimal": self.most_frequent_is_optimal,
            "sampled_mean_cost": float(self.sampled_mean_cost),
            "sampled_valid_mean_cost": (
                float(self.sampled_valid_mean_cost)
                if self.sampled_valid_mean_cost is not None
                else None
            ),
            "optimality_gap": {
                "best_valid_absolute_gap": (
                    float(self.best_valid_absolute_gap)
                    if self.best_valid_absolute_gap is not None
                    else None
                ),
                "best_valid_relative_gap": (
                    float(self.best_valid_relative_gap)
                    if self.best_valid_relative_gap is not None
                    else None
                ),
                "mean_cost_absolute_gap": float(self.mean_cost_absolute_gap),
                "mean_valid_cost_absolute_gap": (
                    float(self.mean_valid_cost_absolute_gap)
                    if self.mean_valid_cost_absolute_gap is not None
                    else None
                ),
                "mean_valid_cost_relative_gap": (
                    float(self.mean_valid_cost_relative_gap)
                    if self.mean_valid_cost_relative_gap is not None
                    else None
                ),
            },
            "classical_optima_discovered_count": self.classical_optima_discovered_count,
            "classical_optima_total_count": self.classical_optima_total_count,
            "all_classical_optima_sampled": self.all_classical_optima_sampled,
        }


def compute_comparison_metrics(
    classical: ClassicalSolution,
    qaoa: QaoaRunResult,
) -> ComparisonMetrics:
    """Compute feasibility rate, optimality gap, and solution-quality comparison."""
    decoded = qaoa.decoded_measurements
    total_shots = qaoa.final_shots

    optimal_bitstrings = {s.logical_bitstring for s in classical.optimal_schedules}
    feasible_entries = [entry for entry in decoded if entry["is_feasible"]]
    feasible_shots = sum(entry["shots"] for entry in feasible_entries)
    infeasible_shots = total_shots - feasible_shots

    optimal_entries = [
        entry for entry in feasible_entries
        if entry["logical_bitstring"] in optimal_bitstrings
    ]
    optimal_shots = sum(entry["shots"] for entry in optimal_entries)

    best_valid = (
        min(feasible_entries, key=lambda e: (e["qubo_cost"], -e["shots"]))
        if feasible_entries
        else None
    )
    most_frequent = decoded[0]

    exact_cost = classical.optimal_cost
    sampled_valid_mean = (
        sum(entry["shots"] * entry["qubo_cost"] for entry in feasible_entries) / feasible_shots
        if feasible_shots > 0
        else None
    )

    if best_valid is not None:
        best_valid_cost = float(best_valid["qubo_cost"])
        best_valid_imb = float(best_valid["workload_imbalance"])
        best_abs_gap = best_valid_cost - exact_cost
        best_rel_gap = (
            best_abs_gap / abs(exact_cost)
            if abs(exact_cost) > 1e-12
            else (0.0 if abs(best_abs_gap) <= 1e-12 else None)
        )
    else:
        best_valid_cost = None
        best_valid_imb = None
        best_abs_gap = None
        best_rel_gap = None

    mean_abs_gap = qaoa.sampled_mean_cost - exact_cost
    if sampled_valid_mean is not None:
        mean_valid_abs_gap = sampled_valid_mean - exact_cost
        mean_valid_rel_gap = (
            mean_valid_abs_gap / abs(exact_cost)
            if abs(exact_cost) > 1e-12
            else (0.0 if abs(mean_valid_abs_gap) <= 1e-12 else None)
        )
    else:
        mean_valid_abs_gap = None
        mean_valid_rel_gap = None

    discovered_optima = {entry["logical_bitstring"] for entry in optimal_entries}

    return ComparisonMetrics(
        total_shots=total_shots,
        feasible_shots=feasible_shots,
        infeasible_shots=infeasible_shots,
        feasibility_rate=feasible_shots / total_shots,
        infeasibility_rate=infeasible_shots / total_shots,
        optimal_sample_shots=optimal_shots,
        optimal_sample_probability=optimal_shots / total_shots,
        classical_optimal_cost=float(exact_cost),
        classical_optimal_imbalance=float(classical.optimal_imbalance),
        best_valid_qaoa_cost=best_valid_cost,
        best_valid_qaoa_imbalance=best_valid_imb,
        best_valid_qaoa_schedule=best_valid,
        most_frequent_qaoa_schedule=most_frequent,
        most_frequent_is_feasible=bool(most_frequent["is_feasible"]),
        most_frequent_is_optimal=(
            most_frequent["logical_bitstring"] in optimal_bitstrings
        ),
        sampled_mean_cost=float(qaoa.sampled_mean_cost),
        sampled_valid_mean_cost=(
            float(sampled_valid_mean) if sampled_valid_mean is not None else None
        ),
        best_valid_absolute_gap=best_abs_gap,
        best_valid_relative_gap=best_rel_gap,
        mean_cost_absolute_gap=float(mean_abs_gap),
        mean_valid_cost_absolute_gap=mean_valid_abs_gap,
        mean_valid_cost_relative_gap=mean_valid_rel_gap,
        classical_optima_discovered_count=len(discovered_optima),
        classical_optima_total_count=len(optimal_bitstrings),
        all_classical_optima_sampled=(len(discovered_optima) == len(optimal_bitstrings)),
    )
