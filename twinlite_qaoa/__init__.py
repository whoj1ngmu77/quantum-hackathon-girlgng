"""TwinLite QAOA quantum optimization module for cloud job scheduling."""

from .classical import ClassicalSolution, solve_exact_classical
from .decoder import (
    DecodedSchedule,
    bits_to_qiskit_bitstring,
    decode_bits,
    decode_measurement_counts,
    decode_qiskit_bitstring,
    qiskit_bitstring_to_bits,
)
from .exporter import build_frontend_payload, export_results_json, solve_and_export
from .ising import IsingHamiltonian, qubo_to_ising
from .metrics import ComparisonMetrics, compute_comparison_metrics
from .problem import SchedulingProblem
from .qaoa import (
    QaoaConfig,
    QaoaRunResult,
    build_qaoa_circuit,
    evaluate_counts_expectation,
    run_qaoa,
    sample_qaoa_circuit,
)
from .qubo import QuboModel, build_scheduling_qubo

__all__ = [
    "ClassicalSolution",
    "ComparisonMetrics",
    "DecodedSchedule",
    "IsingHamiltonian",
    "QaoaConfig",
    "QaoaRunResult",
    "QuboModel",
    "SchedulingProblem",
    "bits_to_qiskit_bitstring",
    "build_frontend_payload",
    "build_qaoa_circuit",
    "build_scheduling_qubo",
    "compute_comparison_metrics",
    "decode_bits",
    "decode_measurement_counts",
    "decode_qiskit_bitstring",
    "evaluate_counts_expectation",
    "export_results_json",
    "qiskit_bitstring_to_bits",
    "qubo_to_ising",
    "run_qaoa",
    "sample_qaoa_circuit",
    "solve_and_export",
    "solve_exact_classical",
]
