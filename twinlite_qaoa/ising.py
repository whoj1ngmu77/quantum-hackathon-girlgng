"""Ising Hamiltonian conversion from QUBO and Qiskit SparsePauliOp construction."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Sequence

import numpy as np

from .qubo import QuboModel

if TYPE_CHECKING:
    from qiskit.quantum_info import SparsePauliOp


@dataclass(frozen=True)
class IsingHamiltonian:
    """Ising spin Hamiltonian ``H_C = constant * I + sum_i h_i Z_i + sum_{i<j} J_{ij} Z_i Z_j``.

    Uses the standard binary-to-spin mapping ``x_i = (1 - z_i) / 2`` where
    ``z_i = +1`` maps to ``|0>`` (``x_i = 0``) and ``z_i = -1`` maps to ``|1>`` (``x_i = 1``).
    """

    num_qubits: int
    local_fields: np.ndarray
    couplings: dict[tuple[int, int], float]
    constant_offset: float

    def evaluate_spin(self, z: Sequence[int]) -> float:
        """Evaluate Ising energy for a spin vector ``z`` in ``{+1, -1}^n``."""
        spins = np.asarray(z, dtype=float)
        if spins.shape != (self.num_qubits,):
            raise ValueError(f"Expected spin vector of length {self.num_qubits}.")
        if not np.all((spins == 1.0) | (spins == -1.0)):
            raise ValueError("Spins must be in {+1, -1}.")
        energy = self.constant_offset + float(np.dot(self.local_fields, spins))
        for (i, j), j_ij in self.couplings.items():
            energy += j_ij * spins[i] * spins[j]
        return float(energy)

    def evaluate_binary(self, x: Sequence[int]) -> float:
        """Evaluate Ising energy for binary vector ``x`` in ``{0, 1}^n``."""
        bits = np.asarray(x, dtype=float)
        if bits.shape != (self.num_qubits,):
            raise ValueError(f"Expected binary vector of length {self.num_qubits}.")
        spins = 1.0 - 2.0 * bits
        return self.evaluate_spin(spins)

    def to_sparse_pauli_op(self, include_identity: bool = True) -> "SparsePauliOp":
        """Convert this Ising model into a Qiskit ``SparsePauliOp``.

        Uses ``SparsePauliOp.from_sparse_list`` with explicit qubit indices to
        guarantee exact alignment with logical variable indices ``0 .. n-1``.
        """
        from qiskit.quantum_info import SparsePauliOp

        terms: list[tuple[str, list[int], float]] = []
        if include_identity and abs(self.constant_offset) > 1e-12:
            terms.append(("I", [0], float(self.constant_offset)))
        for idx, h_i in enumerate(self.local_fields):
            if abs(h_i) > 1e-12:
                terms.append(("Z", [idx], float(h_i)))
        for (i, j), j_ij in sorted(self.couplings.items()):
            if abs(j_ij) > 1e-12:
                terms.append(("ZZ", [i, j], float(j_ij)))

        if not terms:
            terms.append(("I", [0], 0.0))
        return SparsePauliOp.from_sparse_list(terms, num_qubits=self.num_qubits).simplify()

    def to_dict(self) -> dict:
        """Return a JSON-serializable summary of the Ising Hamiltonian."""
        return {
            "num_qubits": self.num_qubits,
            "constant_offset": float(self.constant_offset),
            "local_fields": [float(v) for v in self.local_fields],
            "couplings": {
                f"{i},{j}": float(coeff) for (i, j), coeff in sorted(self.couplings.items())
            },
        }


def qubo_to_ising(qubo: QuboModel) -> IsingHamiltonian:
    """Convert a ``QuboModel`` into an equivalent ``IsingHamiltonian``.

    Substituting ``x_k = (1 - z_k) / 2`` into
        ``C(x) = offset + sum_k q_k x_k + sum_{k<l} Q_{kl} x_k x_l``
    gives:
        - constant = offset + 0.5 * sum_k q_k + 0.25 * sum_{k<l} Q_{kl}
        - h_k      = -0.5 * q_k - 0.25 * sum_{l != k} Q_{kl}
        - J_{kl}   = 0.25 * Q_{kl}
    """
    n = qubo.num_variables
    local_fields = -0.5 * qubo.linear.astype(float).copy()
    constant = float(qubo.offset) + 0.5 * float(np.sum(qubo.linear))
    couplings: dict[tuple[int, int], float] = {}

    for (i, j), q_ij in qubo.quadratic.items():
        constant += 0.25 * q_ij
        local_fields[i] -= 0.25 * q_ij
        local_fields[j] -= 0.25 * q_ij
        j_ij = 0.25 * q_ij
        if abs(j_ij) > 1e-12:
            couplings[(i, j)] = float(j_ij)

    local_fields[np.abs(local_fields) <= 1e-12] = 0.0

    return IsingHamiltonian(
        num_qubits=n,
        local_fields=local_fields,
        couplings=couplings,
        constant_offset=float(constant),
    )
