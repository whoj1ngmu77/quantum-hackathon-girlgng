"""CLI entrypoint for TwinLite QAOA cloud-job scheduling module."""

from __future__ import annotations

import argparse
from pathlib import Path

from twinlite_qaoa import QaoaConfig, SchedulingProblem, solve_and_export


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="TwinLite QAOA Quantum Optimization for 3-job / 2-worker scheduling."
    )
    parser.add_argument(
        "--loads",
        type=float,
        nargs="+",
        default=[1.0, 1.0, 1.0],
        help="Workload weights for the cloud-processing jobs (default: 1.0 1.0 1.0).",
    )
    parser.add_argument(
        "--penalty-weight",
        type=float,
        default=None,
        help="QUBO constraint penalty weight A (default: 4.0 for unit loads, auto-scaled otherwise).",
    )
    parser.add_argument(
        "--balance-weight",
        type=float,
        default=1.0,
        help="QUBO workload balance weight B (default: 1.0).",
    )
    parser.add_argument(
        "--reps",
        type=int,
        default=1,
        help="QAOA circuit depth p (default: 1).",
    )
    parser.add_argument(
        "--opt-shots",
        type=int,
        default=1024,
        help="Aer measurement shots per COBYLA objective evaluation (default: 1024).",
    )
    parser.add_argument(
        "--final-shots",
        type=int,
        default=4096,
        help="Aer measurement shots for final sampling (default: 4096).",
    )
    parser.add_argument(
        "--maxiter",
        type=int,
        default=100,
        help="Maximum COBYLA iterations (default: 100).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="AerSimulator random seed (default: 42).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("outputs/twinlite_qaoa_results.json"),
        help="Output JSON file path for TwinLite frontend integration.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    problem = SchedulingProblem.from_loads(
        job_loads=args.loads,
        penalty_weight=args.penalty_weight,
        balance_weight=args.balance_weight,
    )
    config = QaoaConfig(
        reps=args.reps,
        opt_shots=args.opt_shots,
        final_shots=args.final_shots,
        maxiter=args.maxiter,
        seed=args.seed,
    )
    payload = solve_and_export(problem=problem, qaoa_config=config, output_path=args.output)

    classical = payload["classical"]
    qaoa = payload["qaoa"]
    comp = payload["comparison"]
    gap = comp["optimality_gap"]

    print("=== TwinLite QAOA Cloud Job Scheduling ===")
    print(f"Jobs ({problem.num_jobs}): {list(zip(problem.job_names, problem.job_loads))}")
    print(f"Workers ({problem.num_workers}): {list(problem.worker_names)}")
    print(f"QUBO weights: A={problem.penalty_weight}, B={problem.balance_weight}")
    print()
    print("--- Exact Classical Baseline ---")
    print(f"States evaluated : {classical['total_states']} (feasible: {classical['feasible_states_count']})")
    print(f"Optimal QUBO cost: {classical['optimal_cost']:.4f}")
    print(f"Optimal imbalance: {classical['optimal_imbalance']:.4f}")
    print(f"Optimal schedules: {classical['optimal_schedules_count']}")
    rep = classical["representative_schedule"]
    print(f"Representative   : {rep['qiskit_bitstring']} -> {rep['job_to_worker']} (loads={rep['worker_loads']})")
    print()
    print("--- QAOA (Qiskit Aer + COBYLA) ---")
    print(f"Depth (p)        : {qaoa['reps']} (circuit depth={qaoa['circuit_depth']})")
    print(f"COBYLA evals     : {qaoa['optimizer']['num_function_evals']} (success={qaoa['optimizer']['success']})")
    print(f"Optimal gamma    : {[round(x, 6) for x in qaoa['optimal_gamma']]}")
    print(f"Optimal beta     : {[round(x, 6) for x in qaoa['optimal_beta']]}")
    print(f"Sampled mean cost: {qaoa['sampled_mean_cost']:.6f} ({qaoa['final_shots']} shots)")
    print()
    print("--- Feasibility & Optimality Gap ---")
    print(f"Feasibility rate : {comp['feasibility_rate']:.4%} ({comp['feasible_shots']}/{comp['total_shots']} shots)")
    print(f"Optimal hit rate : {comp['optimal_sample_probability']:.4%} ({comp['optimal_sample_shots']}/{comp['total_shots']} shots)")
    print(f"Best valid QAOA  : cost={comp['best_valid_qaoa_cost']}, imbalance={comp['best_valid_qaoa_imbalance']}")
    if comp["best_valid_qaoa_schedule"] is not None:
        bv = comp["best_valid_qaoa_schedule"]
        print(f"Best valid assign: {bv['qiskit_bitstring']} -> {bv['job_to_worker']} (loads={bv['worker_loads']})")
    mf = comp["most_frequent_qaoa_schedule"]
    print(f"Most frequent    : {mf['qiskit_bitstring']} (shots={mf['shots']}, feasible={mf['is_feasible']}, cost={mf['qubo_cost']})")
    print(f"Best-valid gap   : abs={gap['best_valid_absolute_gap']}, rel={gap['best_valid_relative_gap']}")
    print(f"Mean-valid gap   : abs={gap['mean_valid_cost_absolute_gap']}, rel={gap['mean_valid_cost_relative_gap']}")
    print(f"Mean-all abs gap : {gap['mean_cost_absolute_gap']:.6f}")
    print(f"Optima discovered: {comp['classical_optima_discovered_count']}/{comp['classical_optima_total_count']}")
    print()
    print(f"Exported JSON    : {args.output}")


if __name__ == "__main__":
    main()
