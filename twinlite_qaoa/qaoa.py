"""Parameterized QAOA circuit, Qiskit Aer execution, and COBYLA optimization."""

from __future__ import annotations

import time
from dataclasses import dataclass
from typing import TYPE_CHECKING, Sequence

import numpy as np
from scipy.optimize import minimize

from .decoder import decode_measurement_counts, qiskit_bitstring_to_bits
from .ising import IsingHamiltonian
from .problem import SchedulingProblem
from .qubo import QuboModel

if TYPE_CHECKING:
    from qiskit import QuantumCircuit
    from qiskit.circuit import ParameterVector
    from qiskit_aer import AerSimulator


@dataclass(frozen=True)
class QaoaConfig:
    """Configuration for QAOA circuit depth, Aer shots, and COBYLA."""

    reps: int = 1
    opt_shots: int = 1024
    final_shots: int = 4096
    maxiter: int = 100
    seed: int = 42
    initial_gamma: tuple[float, ...] | None = None
    initial_beta: tuple[float, ...] | None = None

    def __post_init__(self) -> None:
        if self.reps < 1:
            raise ValueError("reps (QAOA depth p) must be >= 1.")
        if self.opt_shots < 1 or self.final_shots < 1:
            raise ValueError("Shot counts must be >= 1.")
        if self.maxiter < 1:
            raise ValueError("maxiter must be >= 1.")


@dataclass(frozen=True)
class QaoaRunResult:
    """Complete result from COBYLA optimization and final Aer sampling."""

    reps: int
    num_qubits: int
    circuit_depth: int
    circuit_gate_counts: dict[str, int]
    optimal_gamma: tuple[float, ...]
    optimal_beta: tuple[float, ...]
    optimized_expected_cost: float
    cobyla_success: bool
    cobyla_message: str
    num_function_evals: int
    optimization_history: tuple[dict, ...]
    final_shots: int
    measurement_counts: dict[str, int]
    decoded_measurements: tuple[dict, ...]
    sampled_mean_cost: float
    optimization_runtime_seconds: float
    sampling_runtime_seconds: float

    def to_dict(self) -> dict:
        return {
            "reps": self.reps,
            "num_qubits": self.num_qubits,
            "circuit_depth": self.circuit_depth,
            "circuit_gate_counts": dict(self.circuit_gate_counts),
            "optimal_gamma": [float(g) for g in self.optimal_gamma],
            "optimal_beta": [float(b) for b in self.optimal_beta],
            "optimized_expected_cost": float(self.optimized_expected_cost),
            "optimizer": {
                "method": "COBYLA",
                "success": bool(self.cobyla_success),
                "message": self.cobyla_message,
                "num_function_evals": int(self.num_function_evals),
            },
            "optimization_history": list(self.optimization_history),
            "final_shots": int(self.final_shots),
            "sampled_mean_cost": float(self.sampled_mean_cost),
            "measurement_counts": dict(self.measurement_counts),
            "decoded_measurements": list(self.decoded_measurements),
            "optimization_runtime_seconds": float(self.optimization_runtime_seconds),
            "sampling_runtime_seconds": float(self.sampling_runtime_seconds),
        }


def build_qaoa_circuit(
    ising: IsingHamiltonian,
    reps: int = 1,
    measure: bool = True,
) -> tuple["QuantumCircuit", "ParameterVector", "ParameterVector"]:
    """Construct a parameterized QAOA circuit for an Ising Hamiltonian.

    Starts in ``|+>^n`` and alternates:
        - Cost layer: ``exp(-i * gamma_l * H_C)`` via ``RZ`` and ``RZZ`` gates
        - Mixer layer: ``exp(-i * beta_l * sum_k X_k)`` via ``RX`` gates
    """
    if reps < 1:
        raise ValueError("reps must be >= 1.")

    from qiskit import QuantumCircuit
    from qiskit.circuit import ParameterVector

    n = ising.num_qubits
    gamma = ParameterVector("gamma", reps)
    beta = ParameterVector("beta", reps)

    qc = QuantumCircuit(n, n if measure else 0, name=f"TwinLite_QAOA_p{reps}")
    qc.h(range(n))

    for layer in range(reps):
        for qubit, h_i in enumerate(ising.local_fields):
            if abs(h_i) > 1e-12:
                qc.rz(2.0 * float(h_i) * gamma[layer], qubit)

        for (i, j), j_ij in sorted(ising.couplings.items()):
            if abs(j_ij) > 1e-12:
                qc.rzz(2.0 * float(j_ij) * gamma[layer], i, j)

        qc.barrier()
        for qubit in range(n):
            qc.rx(2.0 * beta[layer], qubit)

    if measure:
        qc.barrier()
        qc.measure(range(n), range(n))

    return qc, gamma, beta


def evaluate_counts_expectation(
    counts: dict[str, int],
    qubo: QuboModel,
) -> float:
    """Compute empirical QUBO expectation value from Aer measurement counts."""
    total_shots = sum(counts.values())
    if total_shots <= 0:
        raise ValueError("Counts must contain at least one measurement shot.")
    total_energy = 0.0
    for bitstring, count in counts.items():
        bits = qiskit_bitstring_to_bits(bitstring, qubo.num_variables)
        total_energy += float(count) * qubo.evaluate(bits)
    return float(total_energy / total_shots)


def sample_qaoa_circuit(
    transpiled_circuit: "QuantumCircuit",
    gamma_param: "ParameterVector",
    beta_param: "ParameterVector",
    gamma_values: Sequence[float],
    beta_values: Sequence[float],
    simulator: "AerSimulator",
    shots: int,
    seed_simulator: int | None = None,
) -> dict[str, int]:
    """Bind QAOA parameters and execute actual measurements on Qiskit Aer."""
    if len(gamma_values) != len(gamma_param) or len(beta_values) != len(beta_param):
        raise ValueError("Parameter vector length mismatch.")

    param_bindings: dict = {}
    for idx, val in enumerate(gamma_values):
        param_bindings[gamma_param[idx]] = float(val)
    for idx, val in enumerate(beta_values):
        param_bindings[beta_param[idx]] = float(val)

    bound_qc = transpiled_circuit.assign_parameters(param_bindings, inplace=False)
    job = simulator.run(bound_qc, shots=shots, seed_simulator=seed_simulator)
    counts = job.result().get_counts()
    return {str(k): int(v) for k, v in counts.items()}


def run_qaoa(
    problem: SchedulingProblem,
    qubo: QuboModel,
    ising: IsingHamiltonian,
    config: QaoaConfig | None = None,
) -> QaoaRunResult:
    """Optimize QAOA parameters (gamma, beta) with COBYLA on Aer, then sample final shots."""
    from qiskit import transpile
    from qiskit_aer import AerSimulator

    cfg = config if config is not None else QaoaConfig()

    qc, gamma_vec, beta_vec = build_qaoa_circuit(ising, reps=cfg.reps, measure=True)
    simulator = AerSimulator()
    transpiled_qc = transpile(qc, simulator, optimization_level=1)

    if cfg.initial_gamma is not None:
        if len(cfg.initial_gamma) != cfg.reps:
            raise ValueError("initial_gamma length must match reps.")
        init_gamma = np.asarray(cfg.initial_gamma, dtype=float)
    else:
        init_gamma = np.linspace(0.3, 0.7, cfg.reps, dtype=float)

    if cfg.initial_beta is not None:
        if len(cfg.initial_beta) != cfg.reps:
            raise ValueError("initial_beta length must match reps.")
        init_beta = np.asarray(cfg.initial_beta, dtype=float)
    else:
        init_beta = np.linspace(0.6, 0.3, cfg.reps, dtype=float)

    x0 = np.concatenate([init_gamma, init_beta])
    history: list[dict] = []

    def objective(theta: np.ndarray) -> float:
        g_vals = theta[: cfg.reps]
        b_vals = theta[cfg.reps :]
        # Fixed seed per evaluation provides Common Random Numbers for COBYLA stability
        counts = sample_qaoa_circuit(
            transpiled_qc,
            gamma_vec,
            beta_vec,
            g_vals,
            b_vals,
            simulator=simulator,
            shots=cfg.opt_shots,
            seed_simulator=cfg.seed,
        )
        expected_cost = evaluate_counts_expectation(counts, qubo)
        history.append(
            {
                "evaluation": len(history) + 1,
                "gamma": [float(v) for v in g_vals],
                "beta": [float(v) for v in b_vals],
                "expected_cost": float(expected_cost),
            }
        )
        return expected_cost

    opt_start = time.perf_counter()
    res = minimize(
        objective,
        x0,
        method="COBYLA",
        options={"maxiter": cfg.maxiter, "rhobeg": 0.4},
    )
    opt_elapsed = time.perf_counter() - opt_start

    opt_gamma = tuple(float(v) for v in res.x[: cfg.reps])
    opt_beta = tuple(float(v) for v in res.x[cfg.reps :])

    sample_start = time.perf_counter()
    final_counts = sample_qaoa_circuit(
        transpiled_qc,
        gamma_vec,
        beta_vec,
        opt_gamma,
        opt_beta,
        simulator=simulator,
        shots=cfg.final_shots,
        seed_simulator=cfg.seed + 1,
    )
    sample_elapsed = time.perf_counter() - sample_start

    sampled_mean_cost = evaluate_counts_expectation(final_counts, qubo)
    decoded = tuple(decode_measurement_counts(final_counts, problem, qubo=qubo))
    gate_counts = {str(k): int(v) for k, v in qc.count_ops().items()}

    return QaoaRunResult(
        reps=cfg.reps,
        num_qubits=ising.num_qubits,
        circuit_depth=int(qc.depth()),
        circuit_gate_counts=gate_counts,
        optimal_gamma=opt_gamma,
        optimal_beta=opt_beta,
        optimized_expected_cost=float(res.fun),
        cobyla_success=bool(res.success),
        cobyla_message=str(res.message),
        num_function_evals=len(history),
        optimization_history=tuple(history),
        final_shots=cfg.final_shots,
        measurement_counts=final_counts,
        decoded_measurements=decoded,
        sampled_mean_cost=float(sampled_mean_cost),
        optimization_runtime_seconds=float(opt_elapsed),
        sampling_runtime_seconds=float(sample_elapsed),
    )
