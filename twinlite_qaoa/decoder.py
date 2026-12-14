"""Bitstring decoding and feasibility validation for TwinLite scheduling."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Mapping, Sequence

from .problem import SchedulingProblem
from .qubo import QuboModel, build_scheduling_qubo


@dataclass(frozen=True)
class DecodedSchedule:
    """Decoded assignment and workload diagnostics for a 6-bit measurement outcome."""

    qiskit_bitstring: str
    logical_bitstring: str
    bits: tuple[int, ...]
    is_feasible: bool
    job_to_worker: dict[str, str | None]
    worker_to_jobs: dict[str, list[str]]
    worker_loads: dict[str, float]
    workload_imbalance: float
    qubo_cost: float
    violations: tuple[str, ...]

    def to_dict(self) -> dict:
        return {
            "qiskit_bitstring": self.qiskit_bitstring,
            "logical_bitstring": self.logical_bitstring,
            "is_feasible": self.is_feasible,
            "job_to_worker": dict(self.job_to_worker),
            "worker_to_jobs": {k: list(v) for k, v in self.worker_to_jobs.items()},
            "worker_loads": {k: float(v) for k, v in self.worker_loads.items()},
            "workload_imbalance": float(self.workload_imbalance),
            "qubo_cost": float(self.qubo_cost),
            "violations": list(self.violations),
        }


def qiskit_bitstring_to_bits(bitstring: str, num_qubits: int) -> tuple[int, ...]:
    """Convert Qiskit big-endian bitstring (q_{n-1}...q_0) to logical bit tuple (q_0...q_{n-1})."""
    cleaned = bitstring.replace(" ", "").strip()
    if len(cleaned) != num_qubits:
        raise ValueError(
            f"Expected bitstring of length {num_qubits}, got {len(cleaned)} ('{bitstring}')."
        )
    if any(ch not in ("0", "1") for ch in cleaned):
        raise ValueError(f"Invalid binary character in bitstring: '{bitstring}'.")
    # Reverse Qiskit little-endian qubit indexing so index 0 is qubit 0
    return tuple(int(ch) for ch in reversed(cleaned))


def bits_to_qiskit_bitstring(bits: Sequence[int]) -> str:
    """Convert logical bit vector (q_0...q_{n-1}) to Qiskit big-endian bitstring."""
    return "".join(str(int(b)) for b in reversed(bits))


def decode_bits(
    bits: Sequence[int],
    problem: SchedulingProblem,
    qubo: QuboModel | None = None,
) -> DecodedSchedule:
    """Decode logical binary variables into worker assignments and workload balance."""
    if len(bits) != problem.num_variables:
        raise ValueError(
            f"Expected {problem.num_variables} bits, got {len(bits)}."
        )
    bit_tuple = tuple(int(b) for b in bits)
    if any(b not in (0, 1) for b in bit_tuple):
        raise ValueError("All bits must be 0 or 1.")

    active_qubo = qubo if qubo is not None else build_scheduling_qubo(problem)
    qubo_cost = active_qubo.evaluate(bit_tuple)

    worker_to_jobs: dict[str, list[str]] = {w: [] for w in problem.worker_names}
    worker_loads: dict[str, float] = {w: 0.0 for w in problem.worker_names}
    job_to_worker: dict[str, str | None] = {}
    violations: list[str] = []

    for job_idx, job_name in enumerate(problem.job_names):
        load = problem.job_loads[job_idx]
        assigned_workers: list[str] = []
        for worker_idx, worker_name in enumerate(problem.worker_names):
            if bit_tuple[problem.var_index(job_idx, worker_idx)] == 1:
                assigned_workers.append(worker_name)
                worker_to_jobs[worker_name].append(job_name)
                worker_loads[worker_name] += load

        if len(assigned_workers) == 1:
            job_to_worker[job_name] = assigned_workers[0]
        elif len(assigned_workers) == 0:
            job_to_worker[job_name] = None
            violations.append(f"{job_name}: unassigned")
        else:
            job_to_worker[job_name] = None
            violations.append(
                f"{job_name}: assigned to multiple workers ({', '.join(assigned_workers)})"
            )

    load_values = list(worker_loads.values())
    imbalance = abs(load_values[0] - load_values[1])

    return DecodedSchedule(
        qiskit_bitstring=bits_to_qiskit_bitstring(bit_tuple),
        logical_bitstring="".join(str(b) for b in bit_tuple),
        bits=bit_tuple,
        is_feasible=(len(violations) == 0),
        job_to_worker=job_to_worker,
        worker_to_jobs=worker_to_jobs,
        worker_loads=worker_loads,
        workload_imbalance=float(imbalance),
        qubo_cost=float(qubo_cost),
        violations=tuple(violations),
    )


def decode_qiskit_bitstring(
    bitstring: str,
    problem: SchedulingProblem,
    qubo: QuboModel | None = None,
) -> DecodedSchedule:
    """Decode a raw Qiskit measurement bitstring into a ``DecodedSchedule``."""
    bits = qiskit_bitstring_to_bits(bitstring, problem.num_variables)
    return decode_bits(bits, problem, qubo=qubo)


def decode_measurement_counts(
    counts: Mapping[str, int],
    problem: SchedulingProblem,
    qubo: QuboModel | None = None,
) -> list[dict]:
    """Decode all Aer measurement counts sorted by frequency descending, then cost."""
    active_qubo = qubo if qubo is not None else build_scheduling_qubo(problem)
    total_shots = sum(counts.values())
    if total_shots <= 0:
        raise ValueError("Measurement counts must contain at least one shot.")

    decoded_entries: list[dict] = []
    for bitstring, count in counts.items():
        schedule = decode_qiskit_bitstring(bitstring, problem, qubo=active_qubo)
        entry = schedule.to_dict()
        entry["shots"] = int(count)
        entry["probability"] = float(count / total_shots)
        decoded_entries.append(entry)

    decoded_entries.sort(key=lambda item: (-item["shots"], item["qubo_cost"], item["qiskit_bitstring"]))
    return decoded_entries
