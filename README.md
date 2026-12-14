# TwinLite QAOA Quantum Optimization Module

Modular Python QAOA implementation for **TwinLite** (Member 3). It assigns **3 cloud-processing jobs** to **2 workers**, enforcing that each job runs on exactly one worker while balancing worker loads.

> **Scope note:** For a 6-variable problem (2⁶ = 64 states), exact classical brute force is faster and exact. This module demonstrates the complete hybrid **QUBO → Ising → QAOA → Qiskit Aer → COBYLA → classical comparison** workflow for TwinLite. It does **not** claim quantum computational advantage, and it runs on a classical simulator.

> **Boundary:** This module is a separate job-allocation experiment. It does not compress, render or upload 3D models. That is the job of TwinLite's classical asset pipeline (see diagram 1).

## Contents

1. [Where this module sits in TwinLite](#1-where-this-module-sits-in-twinlite)
2. [Problem model](#2-problem-model)
3. [End-to-end pipeline](#3-end-to-end-pipeline)
4. [Module architecture](#4-module-architecture)
5. [QAOA circuit](#5-qaoa-circuit)
6. [Hybrid quantum-classical loop](#6-hybrid-quantum-classical-loop)
7. [Bitstring decoding and validation](#7-bitstring-decoding-and-validation)
8. [Output and frontend data flow](#8-output-and-frontend-data-flow)
9. [Quickstart](#quickstart)
10. [Limitations](#limitations)

---

## 1. Where this module sits in TwinLite

TwinLite has two independent technical workflows. They are connected through the product experience only.

```mermaid
flowchart LR
    subgraph UI["TwinLite frontend"]
        direction TB
        VIEW["3D workspace<br/>and viewer"]
        LAB["Quantum Lab"]
    end

    subgraph CLASSICAL["Classical asset pipeline"]
        direction TB
        INSPECT["GLB/GLTF inspection"] --> COMPRESS["Compression<br/>Meshopt / Draco"]
        COMPRESS --> STORE["Cloud object storage"]
    end

    subgraph QUANTUM["Quantum optimisation module  (this repo)"]
        direction TB
        QAOA["QUBO, Ising,<br/>QAOA on Qiskit Aer"]
        EXACT["Exact classical<br/>baseline"]
    end

    VIEW <-->|"upload, metrics, URLs"| CLASSICAL
    LAB <-->|"results JSON"| QUANTUM

    CLASSICAL -. "no data dependency" .- QUANTUM
```

| Workflow | Purpose | Technology |
| --- | --- | --- |
| Classical asset pipeline | Inspect, compress, store and view 3D models | glTF tooling, cloud storage, Three.js |
| Quantum optimisation (this module) | Explore job-to-worker allocation with QAOA | Qiskit, Qiskit Aer, SciPy COBYLA |

---

## 2. Problem model

Three jobs, each with a load, must be placed on two workers. One binary variable `x[i,w]` is defined per job/worker pair, which gives 6 variables and therefore 6 qubits.

```mermaid
flowchart LR
    subgraph JOBS["Jobs  (loads from CLI or default)"]
        J0["Job 0"]
        J1["Job 1"]
        J2["Job 2"]
    end

    subgraph WORKERS["Workers"]
        W0["Worker 0"]
        W1["Worker 1"]
    end

    J0 -- "x[0,0]" --> W0
    J0 -- "x[0,1]" --> W1
    J1 -- "x[1,0]" --> W0
    J1 -- "x[1,1]" --> W1
    J2 -- "x[2,0]" --> W0
    J2 -- "x[2,1]" --> W1
```

The cost combines a validity penalty and a load-balance term:

$$C(x) = A\sum_i (x_{i,0}+x_{i,1}-1)^2 + B\,(L_0 - L_1)^2$$

```mermaid
flowchart TB
    C["Total cost C of x"]
    C --> P["Assignment penalty<br/>A times sum over jobs of<br/>(x_i0 + x_i1 - 1) squared"]
    C --> B["Balance term<br/>B times (L0 - L1) squared"]
    P --> PD["Enforces exactly one<br/>worker per job"]
    B --> BD["Minimises load difference<br/>between the two workers"]
    L["Worker load L_w = sum over jobs<br/>of load_i times x_i,w"] --> B
```

`A` is the penalty weight and `B` is the balance weight. Both are fields of `SchedulingProblem`.

---

## 3. End-to-end pipeline

```mermaid
flowchart TD
    A["SchedulingProblem<br/>jobs, workers, loads, A, B"] --> B["QUBO builder<br/>qubo.py"]
    B --> C["QUBO to Ising conversion<br/>x = (1 - Z) / 2<br/>ising.py"]
    C --> D["Cost Hamiltonian<br/>Qiskit SparsePauliOp"]
    D --> E["Parameterised QAOA circuit<br/>qaoa.py"]
    E --> F["AerSimulator<br/>shot measurements"]
    F --> G["Expected cost from counts"]
    G --> H{"COBYLA<br/>converged?"}
    H -- "no: update gamma, beta" --> E
    H -- "yes" --> I["Final measurement<br/>histogram"]
    I --> J["Decoder<br/>decoder.py"]
    J --> K["Metrics<br/>metrics.py"]

    B --> L["Exact brute force<br/>all 64 states<br/>classical.py"]
    L --> K

    K --> M["JSON payload<br/>exporter.py"]
    M --> N["CLI output file<br/>run_qaoa.py"]
```

The QAOA branch and the classical branch both start from the same QUBO, so the comparison is made on an identical problem.

---

## 4. Module architecture

```mermaid
flowchart TB
    RUN["run_qaoa.py<br/>CLI runner and summary printer"]
    EXP["exporter.py<br/>solve_and_export"]

    subgraph CORE["Problem definition"]
        PROB["problem.py<br/>SchedulingProblem"]
        QUBO["qubo.py<br/>QUBO formulation"]
        ISING["ising.py<br/>QUBO to Ising,<br/>SparsePauliOp builder"]
    end

    subgraph SOLVERS["Solvers"]
        QAOA["qaoa.py<br/>circuit, Aer, COBYLA"]
        CLS["classical.py<br/>exact brute force"]
    end

    subgraph ANALYSIS["Analysis"]
        DEC["decoder.py<br/>bitstring to assignment"]
        MET["metrics.py<br/>feasibility, optimality gap"]
    end

    RUN --> EXP
    EXP --> PROB
    EXP --> QAOA
    EXP --> CLS
    EXP --> DEC
    EXP --> MET

    PROB --> QUBO
    QUBO --> ISING
    ISING --> QAOA
    QUBO --> CLS
    QAOA --> DEC
    CLS --> DEC
    DEC --> MET
```

| File | Responsibility |
| --- | --- |
| [`twinlite_qaoa/problem.py`](twinlite_qaoa/problem.py) | `SchedulingProblem` definition: jobs, workers, job loads, penalty and balance weights |
| [`twinlite_qaoa/qubo.py`](twinlite_qaoa/qubo.py) | QUBO formulation of the cost function |
| [`twinlite_qaoa/ising.py`](twinlite_qaoa/ising.py) | Exact QUBO-to-Ising conversion and Qiskit `SparsePauliOp` builder |
| [`twinlite_qaoa/classical.py`](twinlite_qaoa/classical.py) | Exact brute-force solver over all 2⁶ = 64 states |
| [`twinlite_qaoa/decoder.py`](twinlite_qaoa/decoder.py) | Qiskit big-endian bitstring decoding into worker assignments, loads and constraint violations |
| [`twinlite_qaoa/qaoa.py`](twinlite_qaoa/qaoa.py) | Parameterised QAOA circuit, `AerSimulator` shot measurements and `COBYLA` optimisation |
| [`twinlite_qaoa/metrics.py`](twinlite_qaoa/metrics.py) | Feasibility rate, optimal sample probability and optimality gap |
| [`twinlite_qaoa/exporter.py`](twinlite_qaoa/exporter.py) | Frontend-ready JSON payload generator (`solve_and_export`) |
| [`run_qaoa.py`](run_qaoa.py) | CLI runner and summary printer |

---

## 5. QAOA circuit

One circuit layer is a cost unitary followed by a mixer unitary. The layers repeat for the configured depth.

```mermaid
flowchart LR
    S["6 qubits<br/>start in zero state"] --> H["H on every qubit<br/>uniform superposition"]

    subgraph LAYER["QAOA layer  (repeated for depth p)"]
        direction LR
        CZ["Cost unitary<br/>RZ for linear terms<br/>RZZ for pairwise terms<br/>angle set by gamma"] --> MX["Mixer unitary<br/>RX on every qubit<br/>angle set by beta"]
    end

    H --> LAYER --> M["Measure all qubits<br/>shots on AerSimulator"]
```

Gate roles:

| Gate | Where | Role |
| --- | --- | --- |
| `H` | Start of circuit | Creates an equal superposition over all 64 assignments |
| `RZ` | Cost layer | Applies the single-qubit Ising field terms |
| `RZZ` | Cost layer | Applies the pairwise Ising coupling terms |
| `RX` | Mixer layer | Moves amplitude between bitstrings so the search can explore |

---

## 6. Hybrid quantum-classical loop

The quantum circuit is evaluated on a simulator. A classical optimiser, COBYLA, tunes the circuit parameters.

```mermaid
sequenceDiagram
    participant O as COBYLA optimiser
    participant C as QAOA circuit builder
    participant A as Qiskit AerSimulator
    participant E as Cost evaluator

    O->>C: gamma, beta (initial guess)
    loop until COBYLA converges
        C->>A: bind parameters and run shots
        A-->>E: measurement counts
        E-->>O: expected cost
        O->>C: updated gamma, beta
    end
    O->>A: final run with optimised parameters
    A-->>E: final measurement histogram
```

---

## 7. Bitstring decoding and validation

Qiskit returns bitstrings in **big-endian** order: the rightmost character is qubit 0. The decoder handles this ordering so that results map correctly back to jobs and workers.

```mermaid
flowchart LR
    BS["Measured bitstring<br/>for example a string of 6 bits"] --> REV["Reorder for Qiskit<br/>big-endian convention"]
    REV --> MAP["Map each bit to<br/>x[i,w]"]
    MAP --> ASG["Worker assignment<br/>per job"]
    MAP --> LD["Worker loads<br/>L0 and L1"]
    MAP --> VIO["Constraint violations"]

    VIO --> FEAS{"Every job on<br/>exactly one worker?"}
    FEAS -- "yes" --> OK["Feasible"]
    FEAS -- "no" --> BAD["Infeasible"]

    ASG --> COST["Cost C of x"]
    LD --> COST
    VIO --> COST
```

A bitstring that assigns a job to both workers, or to neither, violates the constraint and counts as infeasible. Infeasible samples still appear in the histogram and lower the feasibility rate.

---

## 8. Output and frontend data flow

`solve_and_export` runs both solvers on the same problem and produces a single JSON payload for the TwinLite Quantum Lab.

```mermaid
flowchart LR
    subgraph ENGINE["Python engine"]
        direction TB
        Q["QAOA result<br/>Simulated on Qiskit Aer"]
        X["Exact result<br/>Classical brute force"]
        M["Metrics<br/>feasibility rate,<br/>optimal sample probability,<br/>optimality gap"]
        Q --> M
        X --> M
    end

    ENGINE --> EXP["exporter.py<br/>solve_and_export"]
    EXP --> JSON[("JSON payload<br/>outputs/*.json")]
    JSON --> FE["TwinLite Quantum Lab"]

    subgraph PANELS["Frontend views"]
        direction TB
        P1["Problem and QUBO"]
        P2["Circuit view"]
        P3["Measurement histogram"]
        P4["QAOA vs exact comparison"]
    end

    FE --> PANELS
```

Frontend labelling convention: results from QAOA are shown as **Simulated (Qiskit Aer)** and results from brute force are shown as **Classical exact**.

---

## Quickstart

```bash
pip install -r requirements.txt
python run_qaoa.py --output outputs/twinlite_qaoa_results.json
pytest -v
```

Custom job loads example (loads `[2, 1, 1]`, where `{job_1}` vs `{job_2, job_3}` balances to `2.0` vs `2.0`):

```bash
python run_qaoa.py --loads 2 1 1 --output outputs/twinlite_custom_loads.json
```

## Limitations

- The problem has 6 variables, so exact brute force over 64 states is faster than QAOA and always optimal. QAOA is shown here as a workflow demonstration, not as an improvement.
- QAOA runs on a classical simulator (Qiskit Aer). No quantum hardware is used, and no quantum advantage is claimed.
- Result quality depends on circuit depth, shot count, penalty weight `A` and balance weight `B`. A weak QAOA result is a valid outcome and is reported through the optimality gap.
- This module solves job-to-worker allocation only. It has no role in 3D geometry compression, rendering or file upload.
