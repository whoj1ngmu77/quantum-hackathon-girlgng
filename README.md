# TwinLite
 
**Faster delivery of heavy 3D industrial models, plus a quantum experiment on a small scheduling problem.**
 
**Demo video:** https://youtu.be/Ia_t00mJMUo
 
---
 
## What TwinLite does, in plain words
 
Digital twins rely on large 3D models. Big files are slow to process, send and open. TwinLite has two parts:
 
1. **Shrink and deliver 3D models (classical).** Upload a 3D model, inspect it, compress it, store it, and view it in the browser. This is where the measured improvement comes from.
2. **Quantum Lab (experimental).** A separate experiment uses a quantum algorithm (QAOA) to decide how to split 3 jobs between 2 cloud workers fairly. It is checked against an exact classical solver.
 
The two parts share one app, but they do not depend on each other. The quantum part never touches the 3D files.
 
## How to use it
 
1. Open the **3D Workspace** and load a sample model (`DamagedHelmet.glb`) to inspect it.
2. Open **Optimise**, run compression, and compare the original and optimised models side by side.
3. Open **Cloud Assets** to see where the file was stored.
4. Open **Quantum Lab**, review the problem, and run QAOA to see the results and the comparison with the exact answer.
5. Open **History** to see saved run records.
 
## Results
 
### 3D optimisation (classical)
 
Tested on `DamagedHelmet.glb` using Meshopt geometry compression and WebP textures.
 
| Measure | Before | After |
| --- | --- | --- |
| File size | 3,773,916 bytes | 1,494,576 bytes |
| Size reduction | | **60.4%** |
| Triangles | 15,452 | 15,452 (all preserved) |
| Vertices | 14,556 | 14,556 |
| Textures | 5 at 2048 × 2048 | 5 at 2048 × 2048 |
 
The compressed file was reloaded to confirm it decodes correctly. Model statistics were cross-checked with a second, independent GLB parser.
 
**Cloud storage:** Supabase is not configured on the demo machine, so the app uses local storage and says so in the interface. The Supabase upload path has not been tested.
 
### Quantum experiment (simulated)
 
Problem: assign 3 jobs to 2 workers, each job on exactly one worker, with balanced load. This gives 6 yes/no variables, so 6 qubits.
 
| Measure | Result |
| --- | --- |
| Optimiser | COBYLA, 25 evaluations |
| Tuned angles | γ = 0.7993, β = 1.0115 |
| Shots that were valid schedules | **69.73%** |
| Shots that hit the exact optimum | **60.91%** |
| Best valid result | `011001`, matching the exact classical solver |
| Optimality gap | **0.000** |
 
**What this means:** the QAOA found the best possible schedule, and most of its measurements were valid schedules. But with only 64 possible states, a classical solver finds the same answer instantly. This is a demonstration of the full hybrid workflow, not a quantum speedup. It runs on a classical simulator (Qiskit Aer), not quantum hardware.
 
### Tests
 
| Suite | Result |
| --- | --- |
| Python (`pytest`) | 11 / 11 passed |
| Backend (`npm test`) | 5 / 5 passed |
| Frontend (`npm test`) | 5 / 5 passed |
| Frontend build | 0 errors |
 
The interface was checked at 1440×900, 1024×768 and 390×844 with no console errors or overflowing controls.
 
## Limitations
 
- The quantum problem is tiny, so classical brute force is faster and always optimal. No quantum advantage is claimed.
- QAOA runs on a simulator. No quantum hardware is used.
- The exact bottleneck in the industry cloud challenge that inspired this project is unconfirmed. TwinLite is a prototype of one workable approach, not a confirmed fix.
- Cloud upload to Supabase is untested because credentials were not set.
 
---
 
# Technical reference: TwinLite QAOA module
 
Modular Python QAOA implementation for TwinLite (Member 3). It assigns **3 cloud-processing jobs** to **2 workers**, enforcing that each job runs on exactly one worker while balancing worker loads.
 
> **Scope note:** For a 6-variable problem (2⁶ = 64 states), exact classical brute force is faster and exact. This module demonstrates the complete hybrid **QUBO → Ising → QAOA → Qiskit Aer → COBYLA → classical comparison** workflow. It does **not** claim quantum computational advantage, and it runs on a classical simulator.
 
> **Boundary:** This module is a separate job-allocation experiment. It does not compress, render or upload 3D models. That is the job of TwinLite's classical asset pipeline.
 
## Where this module sits in TwinLite
 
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
 
    subgraph QUANTUM["Quantum optimisation module"]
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
| Quantum optimisation | Explore job-to-worker allocation with QAOA | Qiskit, Qiskit Aer, SciPy COBYLA |
 
## Problem model
 
Three jobs, each with a load, must be placed on two workers. One binary variable `x[i,w]` is defined per job/worker pair, giving 6 variables and 6 qubits.
 
```mermaid
flowchart LR
    subgraph JOBS["Jobs"]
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
 
- The first term (weight `A`) enforces exactly one worker per job.
- The second term (weight `B`) minimises the load difference between workers, where worker load is `L_w = Σ load_i · x[i,w]`.
 
Both `A` and `B` are fields of `SchedulingProblem`.
 
## End-to-end pipeline
 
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
 
## Module files
 
| File | Responsibility |
| --- | --- |
| [`twinlite_qaoa/problem.py`](twinlite_qaoa/problem.py) | `SchedulingProblem` definition: jobs, workers, loads, penalty and balance weights |
| [`twinlite_qaoa/qubo.py`](twinlite_qaoa/qubo.py) | QUBO formulation of the cost function |
| [`twinlite_qaoa/ising.py`](twinlite_qaoa/ising.py) | Exact QUBO-to-Ising conversion and Qiskit `SparsePauliOp` builder |
| [`twinlite_qaoa/classical.py`](twinlite_qaoa/classical.py) | Exact brute-force solver over all 2⁶ = 64 states |
| [`twinlite_qaoa/decoder.py`](twinlite_qaoa/decoder.py) | Big-endian bitstring decoding into assignments, loads and violations |
| [`twinlite_qaoa/qaoa.py`](twinlite_qaoa/qaoa.py) | QAOA circuit, `AerSimulator` shots and `COBYLA` optimisation |
| [`twinlite_qaoa/metrics.py`](twinlite_qaoa/metrics.py) | Feasibility rate, optimal sample probability and optimality gap |
| [`twinlite_qaoa/exporter.py`](twinlite_qaoa/exporter.py) | Frontend-ready JSON payload generator (`solve_and_export`) |
| [`run_qaoa.py`](run_qaoa.py) | CLI runner and summary printer |
 
## QAOA circuit
 
One layer is a cost unitary followed by a mixer unitary, repeated for the configured depth.
 
```mermaid
flowchart LR
    S["6 qubits<br/>start in zero state"] --> H["H on every qubit<br/>uniform superposition"]
 
    subgraph LAYER["QAOA layer (repeated for depth p)"]
        direction LR
        CZ["Cost unitary<br/>RZ for linear terms<br/>RZZ for pairwise terms<br/>angle set by gamma"] --> MX["Mixer unitary<br/>RX on every qubit<br/>angle set by beta"]
    end
 
    H --> LAYER --> M["Measure all qubits<br/>shots on AerSimulator"]
```
 
| Gate | Where | Role |
| --- | --- | --- |
| `H` | Start of circuit | Creates an equal superposition over all 64 assignments |
| `RZ` | Cost layer | Applies the single-qubit Ising field terms |
| `RZZ` | Cost layer | Applies the pairwise Ising coupling terms |
| `RX` | Mixer layer | Moves amplitude between bitstrings so the search can explore |
 
## Hybrid quantum-classical loop
 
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
 
## Bitstring decoding and validation
 
Qiskit returns bitstrings in **big-endian** order: the rightmost character is qubit 0. The decoder handles this so results map correctly to jobs and workers.
 
```mermaid
flowchart LR
    BS["Measured bitstring"] --> REV["Reorder for Qiskit<br/>big-endian convention"]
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
 
A bitstring that assigns a job to both workers, or to neither, is infeasible. Infeasible samples still appear in the histogram and lower the feasibility rate.
 
## Output and frontend data flow
 
`solve_and_export` runs both solvers on the same problem and produces one JSON payload for the Quantum Lab.
 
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
 
Labelling convention: QAOA results are shown as **Simulated (Qiskit Aer)** and brute-force results as **Classical exact**.
 
## Quickstart
 
```bash
pip install -r requirements.txt
python run_qaoa.py --output outputs/twinlite_qaoa_results.json
pytest -v
```
 
Custom job loads (loads `[2, 1, 1]` balance to `2.0` vs `2.0`):
 
```bash
python run_qaoa.py --loads 2 1 1 --output outputs/twinlite_custom_loads.json
```
 
Run the full app (from the repo root, three terminals):
 
```bash
# Terminal 1: Python QAOA + exact API
python api/server.py --host 127.0.0.1 --port 8000
 
# Terminal 2: Node 3D optimisation and cloud asset API
cd backend && node server.mjs
 
# Terminal 3: React workstation
cd frontend && npm run dev -- --host --port 5173
```
 
Then open http://127.0.0.1:5173/.
 
## Module limitations
 
- With 6 variables, exact brute force over 64 states is faster than QAOA and always optimal. QAOA is shown as a workflow demonstration, not an improvement.
- QAOA runs on a classical simulator (Qiskit Aer). No quantum hardware is used, and no quantum advantage is claimed.
- Result quality depends on circuit depth, shot count, penalty weight `A` and balance weight `B`. A weak QAOA result is a valid outcome and is reported through the optimality gap.
- This module solves job-to-worker allocation only. It has no role in 3D geometry compression, rendering or file upload.
 
