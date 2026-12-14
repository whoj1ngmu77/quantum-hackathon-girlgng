import type { LessonData } from "../types/academy";

export const LESSONS: LessonData[] = [
  {
    id: 1,
    slug: "classical-vs-quantum-computing",
    title: "Classical vs Quantum Computing",
    topic: "Foundations",
    estimatedMinutes: 3,
    summary:
      "See how classical bits represent one choice at a time while quantum registers manipulate probability amplitudes across all choices together.",
    plainExplanation: [
      "A classical computer stores information in bits that are strictly 0 or 1. To check 64 possible job schedules, it evaluates them one after another (or across a few CPU cores).",
      "A quantum computer uses qubits that can sit in a linear combination of 0 and 1. With 6 qubits, the quantum state holds complex amplitudes for all 64 schedules simultaneously.",
      "Crucially, quantum computing does not magically read out all 64 answers at once—when you measure, you get only one 6-bit string. The art of quantum algorithms like QAOA is shaping amplitudes so good schedules appear more often.",
    ],
    analogyTitle: "Checking a Maze vs Ripples in a Pond",
    analogyText:
      "A classical solver walks down one corridor of a maze at a time. A quantum algorithm sends a wave through the whole maze at once so wrong turns cancel out and promising paths reinforce each other.",
    intuitionBeforeMath:
      "Before looking at symbols, remember: classical capacity grows linearly with bits in a single state, whereas quantum state space doubles with every added qubit—at the cost that measurement collapses it back to one bitstring.",
    mathLatex: "|\\psi\\rangle = \\sum_{x \\in \\{0,1\\}^n} \\alpha_x |x\\rangle, \\qquad \\sum_{x} |\\alpha_x|^2 = 1",
    mathBreakdown:
      "Here n = 6 qubits for TwinLite's 3-job, 2-worker problem, giving 2^6 = 64 basis states |x>. Each complex amplitude alpha_x controls the measurement probability |alpha_x|^2.",
    widgetType: "classical-vs-quantum",
    widgetPrompt:
      "Adjust the number of binary decision variables to see how the candidate state space 2^n grows—and notice why 6 qubits (64 states) is small enough to verify classically.",
    knowledgeCheck: [
      {
        id: "l1-q1",
        prompt: "In TwinLite's 3-job, 2-worker problem (6 qubits), how many raw bitstrings exist?",
        options: ["6", "12", "64", "128"],
        correctIndex: 2,
        explanation: "With 6 binary variables, there are 2^6 = 64 possible raw bitstrings.",
      },
      {
        id: "l1-q2",
        prompt: "Does a quantum computer let you read all 2^n answers simultaneously in one measurement?",
        options: [
          "Yes, one measurement prints every state",
          "No, each measurement shot returns a single bitstring sampled by probability",
          "Only if the circuit has no mixer gates",
          "Yes, when using COBYLA",
        ],
        correctIndex: 1,
        explanation: "Measuring an n-qubit register collapses it to a single n-bit outcome per shot.",
      },
      {
        id: "l1-q3",
        prompt: "Why do we still compare TwinLite's 6-qubit QAOA run against classical brute force?",
        options: [
          "To prove quantum advantage on 6 qubits",
          "Because 64 states are small enough to benchmark feasibility and optimality gaps exactly",
          "Because Qiskit Aer cannot run without a brute-force reference",
          "Because brute force is slower than QAOA on 6 qubits",
        ],
        correctIndex: 1,
        explanation:
          "On 6 qubits, classical brute force is faster and exact—making it an ideal ground-truth benchmark for learning QAOA, not a claim of quantum speedup.",
      },
    ],
  },
  {
    id: 2,
    slug: "qubits-and-superposition",
    title: "Qubits and Superposition",
    topic: "Foundations",
    estimatedMinutes: 4,
    summary:
      "Understand how a Hadamard gate puts a qubit into an equal superposition of |0> and |1> with a controllable phase.",
    plainExplanation: [
      "A single qubit can be in state |0>, state |1>, or any normalized combination alpha|0> + beta|1>. Those coefficients can even carry negative or complex phases.",
      "Every QAOA circuit starts by applying a Hadamard gate (H) to every qubit initialized in |0>. That creates an equal superposition over all 64 candidate bitstrings.",
      "Without relative phase differences, every bitstring would stay equally likely (1/64). Later gates twist phases so interference can distinguish low-cost schedules from high-cost ones.",
    ],
    analogyTitle: "A Spinning Coin Before It Lands",
    analogyText:
      "A classical bit is a coin lying flat as heads or tails. A qubit in superposition is a spinning coin with a rhythm (phase) that affects how two spinning coins combine when they collide.",
    intuitionBeforeMath:
      "Superposition is not 'secretly already heads or tails'—it is a coherent vector in 2D complex space whose probabilities stay 50/50 under H while its phase stores cost information.",
    mathLatex: "H|0\\rangle = |+\\rangle = \\frac{|0\\rangle + |1\\rangle}{\\sqrt{2}}, \\qquad |+\\rangle^{\\otimes 6} = \\frac{1}{\\sqrt{64}} \\sum_{x=0}^{63} |x\\rangle",
    mathBreakdown:
      "Squaring 1/sqrt(64) gives 1/64 probability for each of the 64 TwinLite schedules before cost and mixer rotations act.",
    widgetType: "bloch-superposition",
    widgetPrompt:
      "Slide the superposition mixing angle theta to watch amplitudes |0> and |1> shift smoothly while total probability stays 100%.",
    knowledgeCheck: [
      {
        id: "l2-q1",
        prompt: "What state does TwinLite's QAOA circuit prepare right after the initial Hadamard layer on 6 qubits?",
        options: [
          "All-zeros |000000>",
          "Equal superposition over all 64 bitstrings",
          "Only the 8 feasible schedules",
          "Only the 6 optimal schedules",
        ],
        correctIndex: 1,
        explanation:
          "Applying H to all 6 qubits in |0> produces |+>^6, giving equal 1/64 probability to all 64 basis states.",
      },
      {
        id: "l2-q2",
        prompt: "Why must |alpha|^2 + |beta|^2 equal 1 for a valid qubit state?",
        options: [
          "Because total measurement probability across outcomes must be 100%",
          "Because Qiskit requires integers",
          "Because alpha and beta must always be equal",
          "To force both workers to have equal load",
        ],
        correctIndex: 0,
        explanation: "Probabilities of mutually exclusive measurement outcomes (0 or 1) must sum to 1.",
      },
      {
        id: "l2-q3",
        prompt: "What role do relative phases play in superposition?",
        options: [
          "None—phases never affect anything",
          "They enable constructive and destructive interference in later gates",
          "They permanently lock the qubit into |1>",
          "They double the number of qubits",
        ],
        correctIndex: 1,
        explanation:
          "Cost gates shift phases; mixer gates then convert those phase differences into probability differences via interference.",
      },
    ],
  },
  {
    id: 3,
    slug: "measurement",
    title: "Measurement",
    topic: "Foundations",
    estimatedMinutes: 3,
    summary:
      "Learn why QAOA runs thousands of shots on Qiskit Aer and how Qiskit's bitstring order maps back to TwinLite jobs.",
    plainExplanation: [
      "When Qiskit Aer executes `measure(range(6), range(6))`, each shot samples one classical 6-bit string from the final quantum probability distribution.",
      "Running 1 shot only gives one noisy guess. Running 4,096 shots builds a histogram showing which assignments the quantum circuit favors.",
      "Important Qiskit convention: printed bitstrings list qubit 5 on the left and qubit 0 on the right (`q5 q4 q3 q2 q1 q0`). TwinLite's decoder reverses the string so index 0 is `job_1_on_worker_1`.",
    ],
    analogyTitle: "Polling a Weighted Die",
    analogyText:
      "Rolling a loaded die once cannot tell you which face is heaviest. Rolling it 4,096 times reveals the true probability bar chart.",
    intuitionBeforeMath:
      "Measurement turns a smooth wave of amplitudes into discrete integer shot counts—and empirical averages converge as 1/sqrt(shots).",
    mathLatex: "P(x) = |\\langle x | \\psi(\\gamma, \\beta) \\rangle|^2, \\qquad \\hat{E} = \\frac{1}{N_{\\text{shots}}} \\sum_{x} \\text{count}(x) \\cdot C(x)",
    mathBreakdown:
      "In TwinLite, `evaluate_counts_expectation` weights each measured bitstring's QUBO cost C(x) by how many shots landed on x.",
    widgetType: "measurement-collapse",
    widgetPrompt:
      "Click 'Sample 1 Shot' or 'Sample 100 Shots' to see how individual random collapses accumulate toward the true probability distribution.",
    knowledgeCheck: [
      {
        id: "l3-q1",
        prompt: "In Qiskit's measurement string '011001', which character corresponds to qubit 0 (job_1_on_worker_1)?",
        options: [
          "The leftmost '0'",
          "The rightmost '1'",
          "The middle '1'",
          "Qiskit shuffles qubit order randomly",
        ],
        correctIndex: 1,
        explanation:
          "Qiskit uses big-endian display order q5...q0, so qubit 0 is the rightmost character.",
      },
      {
        id: "l3-q2",
        prompt: "Why does TwinLite run 4,096 shots in the final Aer sampling step?",
        options: [
          "To estimate the output probability distribution reliably from discrete counts",
          "Because 4,096 is the number of classical states",
          "Because COBYLA requires 4,096 qubits",
          "To eliminate all infeasible bitstrings automatically",
        ],
        correctIndex: 0,
        explanation:
          "More shots reduce finite-sampling variance so the histogram accurately reflects the trained circuit's distribution.",
      },
      {
        id: "l3-q3",
        prompt: "Why can the sampled mean cost exceed the best valid QUBO cost (1.0)?",
        options: [
          "Because the circuit is broken",
          "Because the mean averages over all measured shots, including suboptimal and infeasible ones",
          "Because Qiskit adds 10 to every cost",
          "Because COBYLA maximizes cost",
        ],
        correctIndex: 1,
        explanation:
          "The expectation averages across the full distribution, while individual shots can still hit the exact ground cost 1.0.",
      },
    ],
  },
  {
    id: 4,
    slug: "binary-optimisation",
    title: "Binary Optimisation",
    topic: "Optimization",
    estimatedMinutes: 4,
    summary:
      "Model TwinLite's 3 cloud-processing jobs and 2 workers using 6 binary yes/no variables.",
    plainExplanation: [
      "Binary optimization expresses decisions using variables that can only be 0 or 1. In TwinLite, we have 3 jobs (`job_1`, `job_2`, `job_3`) and 2 workers (`worker_1`, `worker_2`).",
      "For each job i and worker j, variable x_{i,j} = 1 if job i runs on worker j, and 0 otherwise. That gives 3 x 2 = 6 binary variables.",
      "Out of 2^6 = 64 possible 6-bit combinations, only 2^3 = 8 are feasible schedules where every job has exactly one worker. All other 56 strings leave a job unassigned or double-assigned.",
    ],
    analogyTitle: "Light Switches on a Dispatch Board",
    analogyText:
      "Each job has two switches: Worker 1 and Worker 2. A valid dispatch turns on exactly one switch per job—never both off and never both on.",
    intuitionBeforeMath:
      "Encoding decisions as binary switches lets us separate 'is this schedule allowed?' (feasibility) from 'how well-balanced are the workers?' (objective).",
    mathLatex: "x_{i,0} + x_{i,1} = 1 \\quad \\forall i \\in \\{0, 1, 2\\}, \\qquad L_j = \\sum_{i=0}^{2} w_i x_{i,j}",
    mathBreakdown:
      "With unit job loads w = [1, 1, 1], any feasible schedule splits 3 jobs as either 3 vs 0 (imbalance 3) or 2 vs 1 (imbalance 1). Six schedules achieve the optimal 2/1 split.",
    widgetType: "binary-assignment",
    widgetPrompt:
      "Toggle each job's worker assignment switches and watch how feasible vs infeasible states arise out of the 64 binary combinations.",
    knowledgeCheck: [
      {
        id: "l4-q1",
        prompt: "How many feasible schedules exist for 3 jobs and 2 workers?",
        options: ["3", "6", "8", "64"],
        correctIndex: 2,
        explanation: "Each of the 3 independent jobs has 2 valid worker choices, giving 2^3 = 8 feasible schedules.",
      },
      {
        id: "l4-q2",
        prompt: "With equal job loads [1, 1, 1], how many of the 8 feasible schedules are optimal?",
        options: ["1", "2", "6", "8"],
        correctIndex: 2,
        explanation: "Six schedules give a 2/1 split (cost 1.0); the other two assign all 3 jobs to one worker (cost 9.0).",
      },
      {
        id: "l4-q3",
        prompt: "What happens if x_{0,0} = 1 and x_{0,1} = 1?",
        options: [
          "Job 1 finishes twice as fast",
          "Job 1 is double-assigned, making the bitstring infeasible",
          "Both workers become idle",
          "It counts as a valid 2/1 split",
        ],
        correctIndex: 1,
        explanation: "Every job must satisfy x_{i,0} + x_{i,1} = 1; summing to 2 violates the single-worker constraint.",
      },
    ],
  },
  {
    id: 5,
    slug: "qubo",
    title: "QUBO Formulation",
    topic: "Optimization",
    estimatedMinutes: 4,
    summary:
      "Turn hard assignment constraints and workload balancing into a single unconstrained quadratic cost function.",
    plainExplanation: [
      "Quantum hardware does not understand 'if/else' constraint rules directly—it only minimizes an energy function. QUBO (Quadratic Unconstrained Binary Optimization) folds constraints right into the objective as penalties.",
      "TwinLite combines two terms: an assignment penalty A * sum_i (x_{i,0} + x_{i,1} - 1)^2 and a balance objective B * (L_0 - L_1)^2.",
      "When a job is assigned to 1 worker, (1 + 0 - 1)^2 = 0 so the penalty disappears. If unassigned or double-assigned, the penalty adds +A (A = 10.0 in `run_qaoa.py` via `from_loads`, or 4.0 in default `SchedulingProblem()`).",
    ],
    analogyTitle: "Tolls on Illegal Shortcuts",
    analogyText:
      "Instead of putting physical walls around illegal roads, QUBO puts a massive toll booth on them so any cost-minimizing driver naturally sticks to legal routes.",
    intuitionBeforeMath:
      "Notice the quadratic identity x^2 = x for binary values in {0, 1}. That lets us collapse squared sums into linear diagonal terms and pairwise cross-terms x_k x_l.",
    mathLatex: "C(x) = A \\sum_{i=0}^{2} (x_{i,0} + x_{i,1} - 1)^2 + B (L_0(x) - L_1(x))^2 = c_0 + x^T Q x",
    mathBreakdown:
      "In TwinLite's backend (`qubo.py`), expanding (x_{i,0}+x_{i,1}-1)^2 yields 1 - x_{i,0} - x_{i,1} + 2 x_{i,0} x_{i,1}, while (L_0-L_1)^2 couples jobs across workers.",
    widgetType: "qubo-penalty",
    widgetPrompt:
      "Test different penalty weights A on a broken schedule vs a valid unbalanced schedule to see why A must outweigh the maximum balance gain.",
    knowledgeCheck: [
      {
        id: "l5-q1",
        prompt: "Why can squared terms x_k^2 in a QUBO be written as linear terms x_k?",
        options: [
          "Because 0^2 = 0 and 1^2 = 1 for binary variables",
          "Because Qiskit drops diagonal terms",
          "Only when A = 4",
          "Because qubits are always positive",
        ],
        correctIndex: 0,
        explanation: "On {0, 1}, x^2 = x identically, so every self-square folds into the linear vector.",
      },
      {
        id: "l5-q2",
        prompt: "What goes wrong if penalty weight A is set way too small (e.g., A = 0.1, B = 1.0)?",
        options: [
          "The circuit runs slower",
          "Leaving all jobs unassigned gives cost 0.3 < 1.0, making an infeasible state globally optimal",
          "All 64 states become feasible",
          "QUBO turns into a linear program",
        ],
        correctIndex: 1,
        explanation:
          "If A is smaller than the imbalance cost of valid schedules, the global minimum becomes an invalid schedule with unassigned jobs.",
      },
      {
        id: "l5-q3",
        prompt: "What does `SchedulingProblem.from_loads([1, 1, 1])` choose for default penalty_weight A?",
        options: ["1.0", "4.0", "10.0", "64.0"],
        correctIndex: 2,
        explanation:
          "from_loads sets penalty_weight = max(4.0, B * (sum(loads)^2) + 1.0) = max(4.0, 1*9 + 1) = 10.0 so infeasible states cannot beat valid ones.",
      },
    ],
  },
  {
    id: 6,
    slug: "ising-hamiltonian",
    title: "Ising Hamiltonian",
    topic: "Optimization",
    estimatedMinutes: 4,
    summary:
      "Translate binary QUBO variables {0, 1} into quantum spin operators Z in {+1, -1} that Qiskit circuits can evolve.",
    plainExplanation: [
      "Qubit gates act naturally on Pauli Z operators whose eigenvalues are +1 (for |0>) and -1 (for |1>), rather than 0 and 1.",
      "Using the exact substitution x_k = (1 - z_k) / 2, TwinLite converts the QUBO into an Ising Hamiltonian H_C = E_0 I + sum_k h_k Z_k + sum_{k<l} J_{kl} Z_k Z_l.",
      "Every single one of the 64 basis states has the exact same energy in H_C as its QUBO cost C(x)—our unit tests check all 64 states to 10^-9 precision!",
    ],
    analogyTitle: "Celsius to Fahrenheit for Energy Landscapes",
    analogyText:
      "Changing from {0, 1} bits to {+1, -1} spins does not change which schedule is best—it just rewrites the exact same score table in the native alphabet of quantum Z gates.",
    intuitionBeforeMath:
      "Notice the minus sign in x_k = (1 - z_k)/2: when qubit k is in |0> (z_k = +1), x_k = 0; when in |1> (z_k = -1), x_k = 1.",
    mathLatex: "x_k = \\frac{1 - Z_k}{2}, \\qquad H_C = E_0 I + \\sum_k h_k Z_k + \\sum_{k<l} J_{kl} Z_k Z_l",
    mathBreakdown:
      "For symmetric worker costs in TwinLite, linear fields h_k cancel to 0 and all problem structure sits in 15 pairwise ZZ couplings J_{kl} plus constant offset E_0.",
    widgetType: "ising-spin-flip",
    widgetPrompt:
      "Flip spins between |0> (z = +1, x = 0) and |1> (z = -1, x = 1) to verify that the Ising energy matches the QUBO cost identically.",
    knowledgeCheck: [
      {
        id: "l6-q1",
        prompt: "Under x_k = (1 - z_k)/2, what spin value z_k corresponds to x_k = 1 (state |1>)?",
        options: ["z_k = 0", "z_k = +1", "z_k = -1", "z_k = +2"],
        correctIndex: 2,
        explanation: "(1 - (-1)) / 2 = 1, matching Qiskit's Pauli Z eigenvalue -1 on |1>.",
      },
      {
        id: "l6-q2",
        prompt: "Does dropping the constant offset E_0 I from the QAOA evolution circuit change the optimal schedule?",
        options: [
          "Yes, it scrambles all energies",
          "No, a constant shifts all energies equally and becomes an unobservable global phase",
          "Only when reps = 1",
          "It flips every bit",
        ],
        correctIndex: 1,
        explanation:
          "exp(-i * gamma * E_0 * I) is a global phase that does not affect measurement probabilities, though E_0 is kept when evaluating total cost.",
      },
      {
        id: "l6-q3",
        prompt: "In TwinLite's default 3-job unit-load Ising model, how many ZZ couplings are active?",
        options: ["3", "6", "15", "36"],
        correctIndex: 2,
        explanation: "All 6 choose 2 = 15 pairs have non-zero J_{kl} couplings (3 intra-job constraints + 12 inter-job balance pairs).",
      },
    ],
  },
  {
    id: 7,
    slug: "qaoa",
    title: "QAOA Architecture",
    topic: "QAOA",
    estimatedMinutes: 4,
    summary:
      "See how QAOA alternates p cost and mixer layers to steer quantum amplitudes toward low-energy schedules.",
    plainExplanation: [
      "QAOA (Quantum Approximate Optimization Algorithm) is a variational quantum algorithm introduced by Farhi, Goldstone, and Gutmann (2014) for combinatorial problems.",
      "It prepares an equal superposition |+>^n, then repeats p layers of two alternating blocks: a Cost Unitary U_C(gamma) and a Mixer Unitary U_B(beta).",
      "With depth p = 1, TwinLite has just 2 tunable parameters (gamma_0, beta_0). Increasing p adds expressive power at the cost of deeper circuits and more parameters to tune.",
    ],
    analogyTitle: "Shaking a Pegboard So Marbles Settle Low",
    analogyText:
      "The Cost unitary tilts each valley's phase according to its cost, while the Mixer unitary lets probability flow between neighboring schedules—like gently shaking a tray so marbles explore valleys.",
    intuitionBeforeMath:
      "QAOA is inspired by discretized adiabatic evolution: start in the easy ground state |+>^n of the mixer and smoothly steer toward the ground state of H_C.",
    mathLatex: "|\\psi(\\gamma, \\beta)\\rangle = \\left(\\prod_{\\ell=1}^{p} U_B(\\beta_\\ell)\\, U_C(\\gamma_\\ell)\\right) |+\\rangle^{\\otimes n}",
    mathBreakdown:
      "TwinLite defaults to p = 1 (`reps=1`), constructing a 6-qubit circuit with H, 15 RZZ gates, 6 RX gates, and 6 measurements.",
    widgetType: "qaoa-pipeline",
    widgetPrompt:
      "Step through the 4 stages of TwinLite's QAOA circuit and inspect how each block transforms the 6-qubit register.",
    knowledgeCheck: [
      {
        id: "l7-q1",
        prompt: "What are the 4 sequential stages of a p = 1 QAOA circuit in TwinLite?",
        options: [
          "Measurement -> Hadamard -> Mixer -> Cost",
          "Hadamard -> Cost unitary -> Mixer unitary -> Measurement",
          "Cost unitary -> Hadamard -> Measurement -> Mixer",
          "COBYLA -> Hadamard -> Aer -> QUBO",
        ],
        correctIndex: 1,
        explanation:
          "The circuit prepares |+>^n with Hadamards, applies U_C(gamma), applies U_B(beta), and measures all qubits.",
      },
      {
        id: "l7-q2",
        prompt: "How many tunable parameters exist in a p = 1 QAOA circuit?",
        options: ["2 (one gamma, one beta)", "6 (one per qubit)", "15 (one per coupling)", "64"],
        correctIndex: 0,
        explanation: "Each QAOA layer l has one cost angle gamma_l and one mixer angle beta_l, so p = 1 has 2 parameters.",
      },
      {
        id: "l7-q3",
        prompt: "Why does QAOA not guarantee 100% optimal shots at p = 1?",
        options: [
          "Because p = 1 is a shallow approximation that leaves some probability on higher-cost states",
          "Because Qiskit Aer intentionally breaks 30% of shots",
          "Because Hadamard gates are noisy",
          "Because 6 qubits are too many for QAOA",
        ],
        correctIndex: 0,
        explanation:
          "Even on an ideal noiseless simulator, shallow depth p = 1 concentrates probability toward low-cost states without eliminating all suboptimal outcomes.",
      },
    ],
  },
  {
    id: 8,
    slug: "cost-and-mixer-hamiltonians",
    title: "Cost & Mixer Hamiltonians",
    topic: "QAOA",
    estimatedMinutes: 4,
    summary:
      "Inspect the exact RZZ and RX gates that implement the cost and mixer unitaries in Qiskit.",
    plainExplanation: [
      "The Cost Unitary U_C(gamma) = exp(-i * gamma * H_C) leaves computational basis probabilities unchanged on its own, because Z and ZZ operators are diagonal—instead, it applies a phase proportional to each bitstring's cost.",
      "In Qiskit, each local field h_k becomes RZ(2 * gamma * h_k) and each coupling J_{kl} becomes RZZ(2 * gamma * J_{kl}).",
      "The Mixer Unitary U_B(beta) = exp(-i * beta * sum_k X_k) applies RX(2 * beta) to every qubit. Because X does not commute with Z, the mixer converts phase differences into constructive and destructive interference.",
    ],
    analogyTitle: "Phase Tagging Followed by Wave Mixing",
    analogyText:
      "The cost layer stamps a hidden color tag (phase) onto each schedule based on its score; the mixer layer blends neighboring schedules so matching tags add up and clashing tags cancel out.",
    intuitionBeforeMath:
      "Notice the factor of 2 in Qiskit's gates: RZZ(theta) = exp(-i * (theta/2) * Z tensor Z), so matching exp(-i * gamma * J * ZZ) requires angle theta = 2 * gamma * J.",
    mathLatex: "U_C(\\gamma) = \\prod_k R_Z(2\\gamma h_k) \\prod_{k<l} R_{ZZ}(2\\gamma J_{kl}), \\qquad U_B(\\beta) = \\prod_{k=0}^{5} R_X(2\\beta)",
    mathBreakdown:
      "Without the mixer U_B(beta), U_C(gamma) would never change any measurement probabilities from the uniform 1/64 baseline!",
    widgetType: "cost-mixer-tug",
    widgetPrompt:
      "Compare what happens with Cost only vs Cost + Mixer to see why non-commuting X rotations are essential for amplitude amplification.",
    knowledgeCheck: [
      {
        id: "l8-q1",
        prompt: "What happens if you set beta = 0 (turning off the mixer) in QAOA?",
        options: [
          "You immediately get 100% optimal schedules",
          "Measurement probabilities remain uniform (1/64 each) regardless of gamma",
          "All qubits collapse to |0>",
          "The QUBO cost becomes 0",
        ],
        correctIndex: 1,
        explanation:
          "U_C(gamma) is diagonal in the computational basis and only changes phases, so without a mixer all basis probabilities stay 1/64.",
      },
      {
        id: "l8-q2",
        prompt: "Why does `twinlite_qaoa/qaoa.py` pass `2.0 * J_ij * gamma` into `qc.rzz(...)`?",
        options: [
          "To make the circuit twice as fast",
          "Because Qiskit defines RZZ(theta) = exp(-i * theta/2 * Z tensor Z)",
          "Because there are 2 workers",
          "To convert radians to degrees",
        ],
        correctIndex: 1,
        explanation:
          "Setting theta = 2 * gamma * J_ij ensures exp(-i * theta/2 * ZZ) equals exp(-i * gamma * J_ij * ZZ).",
      },
      {
        id: "l8-q3",
        prompt: "Which gate family implements the transverse-field mixer in TwinLite's QAOA circuit?",
        options: ["H", "RZZ", "RX", "CNOT"],
        correctIndex: 2,
        explanation: "Each qubit receives qc.rx(2.0 * beta, qubit) to implement exp(-i * beta * X).",
      },
    ],
  },
  {
    id: 9,
    slug: "gamma-and-beta",
    title: "Tuning Gamma and Beta",
    topic: "QAOA",
    estimatedMinutes: 4,
    summary:
      "Explore how the two variational angles (gamma, beta) shape the expected QUBO cost landscape.",
    plainExplanation: [
      "Think of gamma and beta as two control knobs on the QAOA circuit. Bad knob settings can actually concentrate probability on invalid or high-cost bitstrings!",
      "In TwinLite, the landscape over (gamma, beta) is smooth and periodic, but contains peaks and valleys—so picking angles randomly usually gives poor expected cost.",
      "Inspired by interactive QAOA parameter landscapes (like CUDA-Q's triangle-QAOA widget), visually scanning gamma and beta reveals low-energy basins where feasible 2/1 schedules dominate.",
    ],
    analogyTitle: "Focusing a Lens on a Target",
    analogyText:
      "Gamma sets how sharply different costs separate in phase; beta sets how strongly amplitudes swap. Only the right pair brings the valid low-cost schedules into sharp focus.",
    intuitionBeforeMath:
      "The goal of tuning (gamma, beta) is minimizing expected energy <H_C>—pulling the average sampled cost down toward the ground state.",
    mathLatex: "F(\\gamma, \\beta) = \\langle \\psi(\\gamma, \\beta) | H_C | \\psi(\\gamma, \\beta) \\rangle = \\sum_{x=0}^{63} P(x \\mid \\gamma, \\beta)\\, C(x)",
    mathBreakdown:
      "Lower F(gamma, beta) means more probability mass has shifted onto low-cost feasible schedules and away from penalized states.",
    widgetType: "gamma-beta-landscape",
    widgetPrompt:
      "Drag the gamma and beta sliders like a manual optimizer and watch the expected QUBO cost and valid-schedule probability respond.",
    knowledgeCheck: [
      {
        id: "l9-q1",
        prompt: "What quantity is the classical optimizer trying to minimize when tuning gamma and beta?",
        options: [
          "The number of qubits",
          "The expected QUBO cost <H_C> estimated from measurement counts",
          "The total number of shots",
          "The penalty weight A",
        ],
        correctIndex: 1,
        explanation:
          "Minimizing expected energy pulls probability mass toward states with the lowest QUBO cost.",
      },
      {
        id: "l9-q2",
        prompt: "Can a poorly chosen (gamma, beta) perform worse than random guessing?",
        options: [
          "No, QAOA always beats uniform sampling",
          "Yes, wrong angles can constructively interfere on high-cost infeasible states",
          "Only if shots > 1000",
          "Only on real hardware, never in simulation",
        ],
        correctIndex: 1,
        explanation:
          "Quantum interference works both ways: unoptimized angles can amplify high-energy states, raising the expected cost above random guessing.",
      },
      {
        id: "l9-q3",
        prompt: "Which parameter controls the mixer RX(2 * beta) rotation?",
        options: ["gamma", "beta", "penalty_weight", "seed"],
        correctIndex: 1,
        explanation: "beta parameterizes the RX mixer unitary U_B(beta).",
      },
    ],
  },
  {
    id: 10,
    slug: "hybrid-quantum-classical-loop",
    title: "Hybrid Quantum-Classical Loop",
    topic: "Hybrid Execution",
    estimatedMinutes: 4,
    summary:
      "Follow how COBYLA and Qiskit Aer work together in a closed feedback loop—and understand what TwinLite's experiment proves and doesn't prove.",
    plainExplanation: [
      "QAOA is a hybrid algorithm: the quantum processor (here simulated by Qiskit Aer) prepares and measures the parameterized circuit, while a classical computer updates gamma and beta.",
      "TwinLite uses COBYLA (Constrained Optimization BY Linear Approximation), a gradient-free optimizer well suited to shot-based measurements where analytical gradients are unavailable.",
      "To keep COBYLA stable across iterations, TwinLite fixes `seed_simulator` during optimization evaluations, then runs a fresh 4,096-shot Aer measurement at the optimized parameters and compares against exact brute force.",
    ],
    analogyTitle: "An Archer and a Spotter",
    analogyText:
      "The quantum circuit shoots 1,024 arrows at a target per round; the classical spotter (COBYLA) measures the average miss distance and adjusts the aim angles (gamma, beta) for the next round.",
    intuitionBeforeMath:
      "Each loop iteration maps parameters theta = (gamma, beta) to a noisy empirical expectation E_hat(theta), until COBYLA converges and triggers final high-shot sampling.",
    mathLatex: "\\theta^{(t+1)} = \\text{COBYLA}\\Big(\\theta^{(t)},\\; \\hat{E}_{\\text{Aer}}(\\theta^{(t)})\\Big), \\qquad \\text{Gap} = E_{\\text{QAOA}} - E_{\\text{exact}}^*",
    mathBreakdown:
      "Finally, TwinLite computes feasibility rate, optimal sample probability, and optimality gaps against all 64 brute-forced states—transparently showing where classical brute force is still faster at n = 6.",
    widgetType: "hybrid-loop-stepper",
    widgetPrompt:
      "Step through one iteration of the TwinLite hybrid loop: Classical guess -> Aer circuit shots -> QUBO cost evaluation -> COBYLA update -> Final comparison.",
    knowledgeCheck: [
      {
        id: "l10-q1",
        prompt: "Why does TwinLite use COBYLA instead of a gradient-descent optimizer that needs exact derivatives?",
        options: [
          "COBYLA is gradient-free and works directly on black-box shot-sampled cost evaluations",
          "COBYLA runs on the quantum chip",
          "Gradient descent cannot optimize 2 variables",
          "Qiskit Aer does not support Python floats",
        ],
        correctIndex: 0,
        explanation:
          "Finite-shot measurements return stochastic counts without analytical gradients, making derivative-free COBYLA a practical choice.",
      },
      {
        id: "l10-q2",
        prompt: "Why does TwinLite's `qaoa.py` pass a fixed `seed_simulator` inside COBYLA's objective loop?",
        options: [
          "To fabricate results",
          "To provide Common Random Numbers so shot noise does not jitter COBYLA's simplex",
          "To skip running Aer",
          "To force feasibility to 100%",
        ],
        correctIndex: 1,
        explanation:
          "Common Random Numbers keeps shot-based evaluations deterministic for a given angle, helping COBYLA converge reliably before fresh final sampling.",
      },
      {
        id: "l10-q3",
        prompt: "What is the honest takeaway from comparing 6-qubit QAOA with classical brute force?",
        options: [
          "6-qubit QAOA beats classical computers in speed",
          "Classical brute force is faster and exact at 64 states; QAOA demonstrates the end-to-end hybrid optimization pipeline",
          "Brute force cannot find feasible schedules",
          "Optimality gap is always zero for every shot",
        ],
        correctIndex: 1,
        explanation:
          "TwinLite does not claim quantum advantage at 6 qubits; it demonstrates the full QUBO -> Ising -> QAOA -> Aer -> Classical benchmark workflow.",
      },
    ],
  },
];
