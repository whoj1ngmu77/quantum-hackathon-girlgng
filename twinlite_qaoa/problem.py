"""Problem definition for TwinLite cloud job-to-worker scheduling."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Sequence


@dataclass(frozen=True)
class SchedulingProblem:
    """Represents a workload-balanced assignment of cloud jobs to workers.

    Decision variables use logical index ``var_index(job_idx, worker_idx)``:
        ``job_idx * num_workers + worker_idx``
    For 3 jobs and 2 workers, there are 6 binary variables:
        ``[x_{0,0}, x_{0,1}, x_{1,0}, x_{1,1}, x_{2,0}, x_{2,1}]``.
    """

    job_names: tuple[str, ...] = ("job_1", "job_2", "job_3")
    worker_names: tuple[str, ...] = ("worker_1", "worker_2")
    job_loads: tuple[float, ...] = (1.0, 1.0, 1.0)
    penalty_weight: float = 4.0
    balance_weight: float = 1.0

    def __post_init__(self) -> None:
        if len(self.job_names) == 0:
            raise ValueError("At least one job is required.")
        if len(self.worker_names) != 2:
            raise ValueError("This workload-balancing model supports exactly 2 workers.")
        if len(self.job_loads) != len(self.job_names):
            raise ValueError("job_loads length must match job_names length.")
        if any(load <= 0 for load in self.job_loads):
            raise ValueError("All job loads must be strictly positive.")
        if self.penalty_weight <= 0:
            raise ValueError("penalty_weight must be positive.")
        if self.balance_weight < 0:
            raise ValueError("balance_weight must be non-negative.")

    @property
    def num_jobs(self) -> int:
        return len(self.job_names)

    @property
    def num_workers(self) -> int:
        return len(self.worker_names)

    @property
    def num_variables(self) -> int:
        return self.num_jobs * self.num_workers

    @property
    def variable_names(self) -> tuple[str, ...]:
        return tuple(
            f"{job}_on_{worker}"
            for job in self.job_names
            for worker in self.worker_names
        )

    def var_index(self, job_idx: int, worker_idx: int) -> int:
        """Return logical binary-variable index for ``(job_idx, worker_idx)``."""
        if not (0 <= job_idx < self.num_jobs):
            raise IndexError(f"job_idx out of range: {job_idx}")
        if not (0 <= worker_idx < self.num_workers):
            raise IndexError(f"worker_idx out of range: {worker_idx}")
        return job_idx * self.num_workers + worker_idx

    @classmethod
    def from_loads(
        cls,
        job_loads: Sequence[float],
        penalty_weight: float | None = None,
        balance_weight: float = 1.0,
        job_names: Sequence[str] | None = None,
        worker_names: Sequence[str] | None = None,
    ) -> "SchedulingProblem":
        """Create a problem instance from custom job loads with safe penalty defaults."""
        loads = tuple(float(w) for w in job_loads)
        if not loads:
            raise ValueError("job_loads cannot be empty.")
        names = (
            tuple(job_names)
            if job_names is not None
            else tuple(f"job_{i + 1}" for i in range(len(loads)))
        )
        workers = (
            tuple(worker_names)
            if worker_names is not None
            else ("worker_1", "worker_2")
        )
        if penalty_weight is None:
            # Ensure leaving a job unassigned or double-assigning costs more than
            # the maximum possible workload imbalance reduction.
            total_load = sum(loads)
            penalty_weight = max(4.0, balance_weight * (total_load ** 2) + 1.0)
        return cls(
            job_names=names,
            worker_names=workers,
            job_loads=loads,
            penalty_weight=float(penalty_weight),
            balance_weight=float(balance_weight),
        )
