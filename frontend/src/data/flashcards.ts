import type { FlashcardItem } from "../types/academy";

export const FLASHCARDS: FlashcardItem[] = [
  // Lesson 1: Classical vs Quantum Computing
  {
    id: "fc-1-1",
    lessonId: 1,
    topic: "Foundations",
    front: "How many basis states can n qubits hold in superposition?",
    back: "2^n basis states simultaneously as a vector of complex probability amplitudes.",
    formulaLatex: "\\dim(\\mathcal{H}) = 2^n",
  },
  {
    id: "fc-1-2",
    lessonId: 1,
    topic: "Foundations",
    front: "Can a single quantum measurement read all 2^n amplitudes at once?",
    back: "No. Measuring collapses the state to a single n-bit outcome sampled with probability |alpha_x|^2.",
  },
  {
    id: "fc-1-3",
    lessonId: 1,
    topic: "Foundations",
    front: "How many raw configurations exist in TwinLite's 3-job, 2-worker problem?",
    back: "2^6 = 64 configurations, because 3 jobs x 2 workers = 6 binary decision variables.",
  },
  {
    id: "fc-1-4",
    lessonId: 1,
    topic: "Foundations",
    front: "Does TwinLite's 6-qubit QAOA run demonstrate quantum advantage?",
    back: "No. Classical brute force over 64 states takes milliseconds and is exact; QAOA here teaches the hybrid optimization workflow.",
  },

  // Lesson 2: Qubits and Superposition
  {
    id: "fc-2-1",
    lessonId: 2,
    topic: "Foundations",
    front: "What does the Hadamard gate H do to |0>?",
    back: "It creates an equal superposition state |+> = (|0> + |1>) / sqrt(2), giving 50% probability to each outcome.",
    formulaLatex: "H|0\\rangle = \\frac{|0\\rangle + |1\\rangle}{\\sqrt{2}}",
  },
  {
    id: "fc-2-2",
    lessonId: 2,
    topic: "Foundations",
    front: "What constraint must single-qubit amplitudes alpha and beta satisfy?",
    back: "Normalization: |alpha|^2 + |beta|^2 = 1 so total probability equals 100%.",
    formulaLatex: "|\\alpha|^2 + |\\beta|^2 = 1",
  },
  {
    id: "fc-2-3",
    lessonId: 2,
    topic: "Foundations",
    front: "Why does QAOA start by applying H to all 6 qubits?",
    back: "To prepare |+>^6, placing equal 1/64 probability weight on all 64 candidate schedules before optimization.",
  },
  {
    id: "fc-2-4",
    lessonId: 2,
    topic: "Foundations",
    front: "What is the role of relative quantum phase?",
    back: "Phase differences do not change direct Z-basis probabilities alone, but drive constructive and destructive interference in later mixer gates.",
  },

  // Lesson 3: Measurement
  {
    id: "fc-3-1",
    lessonId: 3,
    topic: "Foundations",
    front: "In Qiskit, how are measurement bitstrings ordered?",
    back: "Big-endian display order (q_{n-1} ... q_1 q_0): the rightmost bit is qubit 0 and the leftmost bit is qubit n-1.",
  },
  {
    id: "fc-3-2",
    lessonId: 3,
    topic: "Foundations",
    front: "How does TwinLite's decoder align a Qiskit bitstring with logical variable indices?",
    back: "By reversing the Qiskit string (`reversed(bitstring)`) so index 0 matches qubit 0 (job_1_on_worker_1).",
  },
  {
    id: "fc-3-3",
    lessonId: 3,
    topic: "Foundations",
    front: "What is a 'shot' in Qiskit Aer?",
    back: "One complete execution and measurement of the quantum circuit yielding a single 6-bit sample.",
  },
  {
    id: "fc-3-4",
    lessonId: 3,
    topic: "Foundations",
    front: "How is empirical expected QUBO cost computed from Aer counts?",
    back: "Weighted average over all measured bitstrings: sum(count(x) * C(x)) / total_shots.",
    formulaLatex: "\\hat{E} = \\frac{1}{N}\\sum_x \\text{count}(x)\\,C(x)",
  },

  // Lesson 4: Binary Optimization
  {
    id: "fc-4-1",
    lessonId: 4,
    topic: "Optimization",
    front: "What does binary variable x_{i,j} = 1 mean in TwinLite?",
    back: "Cloud-processing job i is assigned to worker j (with i in {0,1,2} and j in {0,1}).",
  },
  {
    id: "fc-4-2",
    lessonId: 4,
    topic: "Optimization",
    front: "What is TwinLite's feasibility constraint for every job i?",
    back: "Exactly one worker must be assigned to job i: x_{i,0} + x_{i,1} = 1.",
    formulaLatex: "x_{i,0} + x_{i,1} = 1",
  },
  {
    id: "fc-4-3",
    lessonId: 4,
    topic: "Optimization",
    front: "Out of 64 raw bitstrings, how many are feasible schedules?",
    back: "8 feasible schedules (2^3), and 56 infeasible configurations.",
  },
  {
    id: "fc-4-4",
    lessonId: 4,
    topic: "Optimization",
    front: "With equal job loads [1, 1, 1], what is the minimum possible workload imbalance?",
    back: "Imbalance = 1.0 (a 2-job vs 1-job split), achieved by 6 of the 8 feasible schedules.",
  },

  // Lesson 5: QUBO
  {
    id: "fc-5-1",
    lessonId: 5,
    topic: "Optimization",
    front: "What does QUBO stand for?",
    back: "Quadratic Unconstrained Binary Optimization: minimizing c_0 + x^T Q x over x in {0, 1}^n.",
    formulaLatex: "C(x) = c_0 + x^T Q x",
  },
  {
    id: "fc-5-2",
    lessonId: 5,
    topic: "Optimization",
    front: "How does TwinLite penalize invalid job assignments inside QUBO?",
    back: "By adding A * sum_i (x_{i,0} + x_{i,1} - 1)^2, which equals 0 when valid and +A per violated job.",
    formulaLatex: "P_{\\text{assign}} = A\\sum_i (x_{i,0} + x_{i,1} - 1)^2",
  },
  {
    id: "fc-5-3",
    lessonId: 5,
    topic: "Optimization",
    front: "Why can x_k^2 be absorbed into the linear QUBO diagonal?",
    back: "Because for binary variables x_k in {0, 1}, x_k^2 = x_k always holds.",
  },
  {
    id: "fc-5-4",
    lessonId: 5,
    topic: "Optimization",
    front: "What happens if penalty weight A is too small relative to balance weight B?",
    back: "Infeasible states (such as leaving jobs unassigned) can achieve lower cost than valid schedules, breaking global optimality.",
  },

  // Lesson 6: Ising Hamiltonian
  {
    id: "fc-6-1",
    lessonId: 6,
    topic: "Optimization",
    front: "What formula maps binary x_k in {0, 1} to Ising spin z_k in {+1, -1}?",
    back: "x_k = (1 - z_k) / 2, where z_k = +1 maps to |0> (x_k = 0) and z_k = -1 maps to |1> (x_k = 1).",
    formulaLatex: "x_k = \\frac{1 - Z_k}{2}",
  },
  {
    id: "fc-6-2",
    lessonId: 6,
    topic: "Optimization",
    front: "What are the three components of an Ising Hamiltonian?",
    back: "Constant offset E_0 I, single-qubit local fields sum_k h_k Z_k, and pairwise couplings sum_{k<l} J_{kl} Z_k Z_l.",
    formulaLatex: "H_C = E_0 I + \\sum_k h_k Z_k + \\sum_{k<l} J_{kl} Z_k Z_l",
  },
  {
    id: "fc-6-3",
    lessonId: 6,
    topic: "Optimization",
    front: "Why do local fields h_k vanish in TwinLite's symmetric 3-job unit-load Ising model?",
    back: "Because both workers have identical cost coefficients, making the energy invariant under swapping worker 1 and worker 2.",
  },
  {
    id: "fc-6-4",
    lessonId: 6,
    topic: "Optimization",
    front: "How is Ising energy related to QUBO cost on every basis state?",
    back: "They are mathematically identical: <x|H_C|x> = C(x) for all 64 binary configurations.",
  },

  // Lesson 7: QAOA
  {
    id: "fc-7-1",
    lessonId: 7,
    topic: "QAOA",
    front: "What does QAOA stand for?",
    back: "Quantum Approximate Optimization Algorithm (Farhi, Goldstone, and Gutmann, 2014).",
  },
  {
    id: "fc-7-2",
    lessonId: 7,
    topic: "QAOA",
    front: "What does circuit depth p (`reps`) control in QAOA?",
    back: "The number of alternating (Cost, Mixer) layers; p = 1 uses 2 variational angles (gamma_0, beta_0).",
  },
  {
    id: "fc-7-3",
    lessonId: 7,
    topic: "QAOA",
    front: "List the 4 stages of TwinLite's p = 1 QAOA circuit in order.",
    back: "1) Hadamard |+>^6 -> 2) Cost Unitary U_C(gamma) -> 3) Mixer Unitary U_B(beta) -> 4) Measurement.",
  },
  {
    id: "fc-7-4",
    lessonId: 7,
    topic: "QAOA",
    front: "Why can QAOA sample an optimal 1.0-cost schedule even when its mean cost is > 1.0?",
    back: "Mean cost averages across the entire output distribution, while individual measurement shots can still land on ground-energy states.",
  },

  // Lesson 8: Cost and Mixer Hamiltonians
  {
    id: "fc-8-1",
    lessonId: 8,
    topic: "QAOA",
    front: "Which Qiskit gates implement the Cost Unitary U_C(gamma)?",
    back: "RZ(2 * gamma * h_k) for local fields and RZZ(2 * gamma * J_{kl}) for two-qubit couplings.",
    formulaLatex: "R_{ZZ}(2\\gamma J_{kl}) = e^{-i\\gamma J_{kl} Z_k Z_l}",
  },
  {
    id: "fc-8-2",
    lessonId: 8,
    topic: "QAOA",
    front: "Which Qiskit gate implements the Mixer Unitary U_B(beta)?",
    back: "RX(2 * beta) applied to every qubit, generating exp(-i * beta * sum_k X_k).",
    formulaLatex: "R_X(2\\beta) = e^{-i\\beta X}",
  },
  {
    id: "fc-8-3",
    lessonId: 8,
    topic: "QAOA",
    front: "Why can't the Cost Unitary alone amplify good solutions?",
    back: "Because H_C is diagonal in the Z basis—it only alters phases, leaving basis-state probabilities unchanged until the X mixer interferes them.",
  },
  {
    id: "fc-8-4",
    lessonId: 8,
    topic: "QAOA",
    front: "Why does `qaoa.py` multiply angles by 2.0 in `qc.rz`, `qc.rzz`, and `qc.rx`?",
    back: "Because Qiskit defines rotation gates with a half-angle convention R_P(theta) = exp(-i * theta/2 * P).",
  },

  // Lesson 9: Gamma and Beta
  {
    id: "fc-9-1",
    lessonId: 9,
    topic: "QAOA",
    front: "What is the role of gamma in QAOA?",
    back: "The cost angle controlling phase separation proportional to each schedule's Ising energy.",
  },
  {
    id: "fc-9-2",
    lessonId: 9,
    topic: "QAOA",
    front: "What is the role of beta in QAOA?",
    back: "The mixer angle controlling amplitude transitions across bitstrings via X rotations.",
  },
  {
    id: "fc-9-3",
    lessonId: 9,
    topic: "QAOA",
    front: "What objective surface does tuning (gamma, beta) explore?",
    back: "The expected cost surface F(gamma, beta) = <psi(gamma, beta)|H_C|psi(gamma, beta)>.",
  },
  {
    id: "fc-9-4",
    lessonId: 9,
    topic: "QAOA",
    front: "Can bad (gamma, beta) values produce worse results than uniform random sampling?",
    back: "Yes. Destructive interference on optimal states can raise expected cost above the uniform baseline.",
  },

  // Lesson 10: Hybrid Quantum-Classical Loop
  {
    id: "fc-10-1",
    lessonId: 10,
    topic: "Hybrid Execution",
    front: "Why does TwinLite use COBYLA as its classical optimizer?",
    back: "COBYLA is derivative-free, so it can optimize shot-sampled expectation values without requiring analytical gradients.",
  },
  {
    id: "fc-10-2",
    lessonId: 10,
    topic: "Hybrid Execution",
    front: "What are Feasibility Rate and Optimal Hit Probability in TwinLite?",
    back: "Feasibility rate is the fraction of shots yielding valid schedules; optimal hit probability is the fraction matching an exact classical optimum.",
  },
  {
    id: "fc-10-3",
    lessonId: 10,
    topic: "Hybrid Execution",
    front: "What is the Best-Valid Optimality Gap?",
    back: "best_valid_qaoa_cost - classical_optimal_cost (and divided by |classical_optimal_cost| for the relative gap).",
    formulaLatex: "\\text{Gap}_{\\text{abs}} = E_{\\text{QAOA}}^{\\text{best valid}} - E_{\\text{exact}}^*",
  },
  {
    id: "fc-10-4",
    lessonId: 10,
    topic: "Hybrid Execution",
    front: "Why does TwinLite include an exact brute-force classical solver alongside QAOA?",
    back: "To verify penalty scaling, measure feasibility and optimality gaps accurately, and keep claims honest on a 6-variable problem.",
  },
];
