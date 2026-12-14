"""QUBO formulation for TwinLite job-to-worker scheduling."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Mapping, Sequence

import numpy as np

from .problem import SchedulingProblem


@dataclass(frozen=True)
class QuboModel:
    """Quadratic Unconstrained Binary Optimization representation.

    Objective value for binary vector ``x`` in ``{0, 1}^n``:
        ``C(x) = offset + sum_i linear[i] * x[i] + sum_{i < j} quadratic[(i, j)] * x[i] * x[j]``
    Equivalently, using the symmetric matrix ``Q``:
        ``C(x) = offset + x^T @ Q @ x``
    """

    num_variables: int
    variable_names: tuple[str, ...]
    linear: np.ndarray
    quadratic: dict[tuple[int, int], float]
    matrix: np.ndarray
    offset: float

    def evaluate(self, x: Sequence[int]) -> float:
        """Evaluate the QUBO objective for a binary vector ``x``."""
        vec = np.asarray(x, dtype=float)
        if vec.shape != (self.num_variables,):
            raise ValueError(
                f"Expected binary vector of length {self.num_variables}, got {vec.shape}."
            )
        if not np.all((vec == 0.0) | (vec == 1.0)):
            raise ValueError("QUBO evaluation requires binary values in {0, 1}.")
        return float(self.offset + vec @ self.matrix @ vec)

    def to_dict(self) -> dict:
        """Return a JSON-serializable summary of the QUBO model."""
        return {
            "num_variables": self.num_variables,
            "variable_names": list(self.variable_names),
            "offset": float(self.offset),
            "linear": [float(v) for v in self.linear],
            "quadratic": {
                f"{i},{j}": float(coeff) for (i, j), coeff in sorted(self.quadratic.items())
            },
            "matrix": [[float(cell) for cell in row] for row in self.matrix],
        }


def build_scheduling_qubo(problem: SchedulingProblem) -> QuboModel:
    """Build the QUBO for assigning jobs to 2 workers while balancing workload.

    Formulation:
        C(x) = A * sum_i (x_{i,0} + x_{i,1} - 1)^2 + B * (L_0(x) - L_1(x))^2
    where:
        L_0(x) = sum_i w_i * x_{i,0}
        L_1(x) = sum_i w_i * x_{i,1}
    """
    n = problem.num_variables
    a = problem.penalty_weight
    b = problem.balance_weight

    linear = np.zeros(n, dtype=float)
    quadratic: dict[tuple[int, int], float] = {}
    offset = 0.0

    def add_quadratic(u: int, v: int, coeff: float) -> None:
        if coeff == 0.0:
            return
        if u == v:
            linear[u] += coeff
            return
        pair = (u, v) if u < v else (v, u)
        quadratic[pair] = quadratic.get(pair, 0.0) + coeff

    # 1. Exactly-one-worker-per-job penalty:
    #    A * (x_{i,0} + x_{i,1} - 1)^2 = A * (1 - x_{i,0} - x_{i,1} + 2*x_{i,0}*x_{i,1})
    for job_idx in range(problem.num_jobs):
        idx0 = problem.var_index(job_idx, 0)
        idx1 = problem.var_index(job_idx, 1)
        offset += a
        linear[idx0] -= a
        linear[idx1] -= a
        add_quadratic(idx0, idx1, 2.0 * a)

    # 2. Workload balance objective:
    #    L_0 - L_1 = sum_i w_i * (x_{i,0} - x_{i,1}) = sum_k s_k * x_k
    #    B * (sum_k s_k * x_k)^2 = B * (sum_k s_k^2 * x_k + sum_{k<l} 2*s_k*s_l * x_k * x_l)
    signed_loads = np.zeros(n, dtype=float)
    for job_idx, load in enumerate(problem.job_loads):
        signed_loads[problem.var_index(job_idx, 0)] = load
        signed_loads[problem.var_index(job_idx, 1)] = -load

    for k in range(n):
        linear[k] += b * (signed_loads[k] ** 2)
        for l in range(k + 1, n):
            add_quadratic(k, l, 2.0 * b * signed_loads[k] * signed_loads[l])

    # Prune near-zero entries for clarity
    cleaned_quadratic = {
        pair: coeff for pair, coeff in quadratic.items() if abs(coeff) > 1e-12
    }

    # Construct symmetric matrix Q such that x^T Q x + offset == C(x)
    matrix = np.diag(linear.copy())
    for (i, j), coeff in cleaned_quadratic.items():
        matrix[i, j] += 0.5 * coeff
        matrix[j, i] += 0.5 * coeff

    return QuboModel(
        num_variables=n,
        variable_names=problem.variable_names,
        linear=linear,
        quadratic=cleaned_quadratic,
        matrix=matrix,
        offset=float(offset),
    )
