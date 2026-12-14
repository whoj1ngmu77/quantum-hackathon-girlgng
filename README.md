# TwinLite QAOA Quantum Optimization Module

Modular Python QAOA implementation for **TwinLite** (Member 3), assigning **3 cloud-processing jobs** to **2 workers** while enforcing valid single-worker assignment and balancing worker loads.

> **Scope note:** For a 6-variable problem (2⁶ = 64 states), exact classical brute force is faster and exact. This module demonstrates the complete hybrid QUBO → Ising → QAOA → Qiskit Aer → COBYLA → classical comparison workflow for TwinLite without claiming quantum computational advantage.

## Architecture

- [`twinlite_qaoa/problem.py`](twinlite_qaoa/problem.py): `SchedulingProblem` definition (jobs, workers, job loads, penalty and balance weights).
- [`twinlite_qaoa/qubo.py`](twinlite_qaoa/qubo.py): QUBO formulation $C(x) = A\sum_i(x_{i,0}+x_{i,1}-1)^2 + B(L_0 - L_1)^2$.
- [`twinlite_qaoa/ising.py`](twinlite_qaoa/ising.py): Exact QUBO-to-Ising conversion ($x_k = (1 - Z_k)/2$) and Qiskit `SparsePauliOp` builder.
- [`twinlite_qaoa/classical.py`](twinlite_qaoa/classical.py): Exact brute-force solver over all $2^6 = 64$ states.
- [`twinlite_qaoa/decoder.py`](twinlite_qaoa/decoder.py): Qiskit big-endian bitstring decoding into worker assignments, loads, and constraint violations.
- [`twinlite_qaoa/qaoa.py`](twinlite_qaoa/qaoa.py): Parameterized QAOA circuit (`H`, `RZ`, `RZZ`, `RX`), Qiskit `AerSimulator` shot measurements, and `COBYLA` optimization.
- [`twinlite_qaoa/metrics.py`](twinlite_qaoa/metrics.py): Feasibility rate, optimal sample probability, and optimality gap calculations.
- [`twinlite_qaoa/exporter.py`](twinlite_qaoa/exporter.py): Frontend-ready JSON payload generator (`solve_and_export`).
- [`run_qaoa.py`](run_qaoa.py): CLI runner and summary printer.

## Quickstart

```bash
pip install -r requirements.txt
python run_qaoa.py --output outputs/twinlite_qaoa_results.json
pytest -v
```

Custom job loads example (e.g., loads `[2, 1, 1]` where `{job_1}` vs `{job_2, job_3}` balances to `2.0` vs `2.0`):

```bash
python run_qaoa.py --loads 2 1 1 --output outputs/twinlite_custom_loads.json
```
