import type { ChallengeRecord } from "../types/academy";

export const ACADEMY_CHALLENGES: ChallengeRecord[] = [
  {
    id: "chal-first-lesson",
    title: "Quantum Curious",
    description: "Complete your first lesson in the TwinLite Quantum Academy pathway.",
    completed: false,
  },
  {
    id: "chal-five-lessons",
    title: "QUBO Apprentice",
    description: "Complete Lessons 1 through 5 (up to the QUBO formulation).",
    completed: false,
  },
  {
    id: "chal-all-lessons",
    title: "QAOA Graduate",
    description: "Complete all 10 lessons from Qubits to the Hybrid Loop.",
    completed: false,
  },
  {
    id: "chal-flashcards-15",
    title: "Memory Master",
    description: "Mark at least 15 flashcards as Known across any decks.",
    completed: false,
  },
  {
    id: "chal-quiz-80",
    title: "Sharp Optimizer",
    description: "Score 80% or higher on any difficulty quiz.",
    completed: false,
  },
  {
    id: "chal-lab-run",
    title: "Real Aer Experimenter",
    description: "Run the live Qiskit Aer simulation in the Guided Lab.",
    completed: false,
  },
];
