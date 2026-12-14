"""JSON export and end-to-end runner for TwinLite frontend integration."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from .classical import ClassicalSolution, solve_exact_classical
from .ising import IsingHamiltonian, qubo_to_ising
from .metrics import ComparisonMetrics, compute_comparison_metrics
from .problem import SchedulingProblem
from .qaoa import QaoaConfig, QaoaRunResult, run_qaoa
from .qubo import QuboModel, build_scheduling_qubo


def build_frontend_payload(
    problem: SchedulingProblem,
    qubo: QuboModel,
    ising: IsingHamiltonian,
    classical: ClassicalSolution,
    qaoa: QaoaRunResult,
    metrics: ComparisonMetrics,
    top_k_measurements: int = 12,
) -> dict:
    """Assemble a clean, frontend-ready JSON payload for TwinLite."""
    return {
        "schema_version": "1.0.0",
        "module": "twinlite_qaoa",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "notes": (
            "Ideal local Qiskit Aer simulation of QAOA vs exact classical brute force "
            "for 3 cloud-processing jobs on 2 workers. Intended as a hybrid workflow "
            "demonstration, not a demonstration of quantum advantage."
        ),
        "problem": {
            "num_jobs": problem.num_jobs,
            "num_workers": problem.num_workers,
            "num_variables": problem.num_variables,
            "job_names": list(problem.job_names),
            "worker_names": list(problem.worker_names),
            "job_loads": [float(w) for w in problem.job_loads],
            "penalty_weight": float(problem.penalty_weight),
            "balance_weight": float(problem.balance_weight),
            "variable_names": list(problem.variable_names),
        },
        "qubo": qubo.to_dict(),
        "ising": ising.to_dict(),
        "classical": classical.to_dict(),
        "qaoa": {
            **qaoa.to_dict(),
            "top_decoded_measurements": list(qaoa.decoded_measurements[:top_k_measurements]),
        },
        "comparison": metrics.to_dict(),
    }


def export_results_json(payload: dict, output_path: str | Path) -> Path:
    """Write the frontend payload to a formatted JSON file."""
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return path


def solve_and_export(
    problem: SchedulingProblem | None = None,
    qaoa_config: QaoaConfig | None = None,
    output_path: str | Path | None = None,
) -> dict:
    """Run the full TwinLite QAOA + Classical pipeline and optionally export JSON."""
    active_problem = problem if problem is not None else SchedulingProblem()
    qubo = build_scheduling_qubo(active_problem)
    ising = qubo_to_ising(qubo)
    classical = solve_exact_classical(active_problem, qubo=qubo)
    qaoa = run_qaoa(active_problem, qubo=qubo, ising=ising, config=qaoa_config)
    metrics = compute_comparison_metrics(classical, qaoa)
    payload = build_frontend_payload(active_problem, qubo, ising, classical, qaoa, metrics)

    if output_path is not None:
        export_results_json(payload, output_path)
    return payload
