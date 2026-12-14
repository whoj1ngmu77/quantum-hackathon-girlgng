export interface ProblemConfig {
  num_jobs: number;
  num_workers: number;
  num_variables: number;
  job_names: string[];
  worker_names: string[];
  job_loads: number[];
  penalty_weight: number;
  balance_weight: number;
  variable_names: string[];
}

export interface QuboModelData {
  num_variables: number;
  variable_names: string[];
  offset: number;
  linear: number[];
  quadratic: Record<string, number>;
  matrix: number[][];
}

export interface IsingModelData {
  num_qubits: number;
  constant_offset: number;
  local_fields: number[];
  couplings: Record<string, number>;
}

export interface DecodedScheduleData {
  qiskit_bitstring: string;
  logical_bitstring: string;
  is_feasible: boolean;
  job_to_worker: Record<string, string | null>;
  worker_to_jobs: Record<string, string[]>;
  worker_loads: Record<string, number>;
  workload_imbalance: number;
  qubo_cost: number;
  violations: string[];
  shots?: number;
  probability?: number;
}

export interface ClassicalSolutionData {
  method: string;
  total_states: number;
  feasible_states_count: number;
  infeasible_states_count: number;
  optimal_cost: number;
  optimal_imbalance: number;
  optimal_schedules_count: number;
  optimal_bitstrings_qiskit: string[];
  optimal_bitstrings_logical: string[];
  representative_schedule: DecodedScheduleData;
  optimal_schedules: DecodedScheduleData[];
  runtime_seconds: number;
}

export interface CircuitGateSpec {
  gate: string;
  qubits: number[];
  clbits: number[];
  layer: number | null;
  stage: "hadamard" | "cost" | "mixer" | "measurement";
  params: string[];
}

export interface CircuitSpecData {
  num_qubits: number;
  num_clbits: number;
  reps: number;
  circuit_depth: number;
  gate_counts: Record<string, number>;
  gates: CircuitGateSpec[];
}

export interface ProblemBundle {
  problem: ProblemConfig;
  qubo: QuboModelData;
  ising: IsingModelData;
  classical: ClassicalSolutionData;
  circuit: CircuitSpecData;
}

export interface QaoaRunPayload extends ProblemBundle {
  schema_version: string;
  module: string;
  generated_at_utc: string;
  notes: string;
  qaoa: {
    reps: number;
    num_qubits: number;
    circuit_depth: number;
    circuit_gate_counts: Record<string, number>;
    optimal_gamma: number[];
    optimal_beta: number[];
    optimized_expected_cost: number;
    optimizer: {
      method: string;
      success: boolean;
      message: string;
      num_function_evals: number;
    };
    optimization_history: Array<{
      evaluation: number;
      gamma: number[];
      beta: number[];
      expected_cost: number;
    }>;
    final_shots: number;
    sampled_mean_cost: number;
    measurement_counts: Record<string, number>;
    decoded_measurements: DecodedScheduleData[];
    top_decoded_measurements: DecodedScheduleData[];
    optimization_runtime_seconds: number;
    sampling_runtime_seconds: number;
  };
  comparison: {
    total_shots: number;
    feasible_shots: number;
    infeasible_shots: number;
    feasibility_rate: number;
    infeasibility_rate: number;
    optimal_sample_shots: number;
    optimal_sample_probability: number;
    classical_optimal_cost: number;
    classical_optimal_imbalance: number;
    best_valid_qaoa_cost: number | null;
    best_valid_qaoa_imbalance: number | null;
    best_valid_qaoa_schedule: DecodedScheduleData | null;
    most_frequent_qaoa_schedule: DecodedScheduleData;
    most_frequent_is_feasible: boolean;
    most_frequent_is_optimal: boolean;
    sampled_mean_cost: number;
    sampled_valid_mean_cost: number | null;
    optimality_gap: {
      best_valid_absolute_gap: number | null;
      best_valid_relative_gap: number | null;
      mean_cost_absolute_gap: number;
      mean_valid_cost_absolute_gap: number | null;
      mean_valid_cost_relative_gap: number | null;
    };
    classical_optima_discovered_count: number;
    classical_optima_total_count: number;
    all_classical_optima_sampled: boolean;
  };
}

export type LessonTopic =
  | "Foundations"
  | "Optimization"
  | "QAOA"
  | "Hybrid Execution";

export type LessonWidgetType =
  | "classical-vs-quantum"
  | "bloch-superposition"
  | "measurement-collapse"
  | "binary-assignment"
  | "qubo-penalty"
  | "ising-spin-flip"
  | "qaoa-pipeline"
  | "cost-mixer-tug"
  | "gamma-beta-landscape"
  | "hybrid-loop-stepper";

export interface LessonCheckQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonData {
  id: number;
  slug: string;
  title: string;
  topic: LessonTopic;
  estimatedMinutes: number;
  summary: string;
  plainExplanation: string[];
  analogyTitle: string;
  analogyText: string;
  intuitionBeforeMath: string;
  mathLatex: string;
  mathBreakdown: string;
  widgetType: LessonWidgetType;
  widgetPrompt: string;
  knowledgeCheck: LessonCheckQuestion[];
}

export interface FlashcardItem {
  id: string;
  lessonId: number;
  topic: LessonTopic;
  front: string;
  back: string;
  formulaLatex?: string;
}

export type QuizDifficulty = "beginner" | "intermediate" | "advanced";

export type QuizQuestion =
  | {
      id: string;
      difficulty: QuizDifficulty;
      topic: LessonTopic;
      type: "multiple-choice";
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }
  | {
      id: string;
      difficulty: QuizDifficulty;
      topic: LessonTopic;
      type: "true-false";
      prompt: string;
      correctAnswer: boolean;
      explanation: string;
    }
  | {
      id: string;
      difficulty: QuizDifficulty;
      topic: LessonTopic;
      type: "matching";
      prompt: string;
      pairs: Array<{ left: string; right: string }>;
      explanation: string;
    }
  | {
      id: string;
      difficulty: QuizDifficulty;
      topic: LessonTopic;
      type: "ordering";
      prompt: string;
      correctOrder: string[];
      explanation: string;
    }
  | {
      id: string;
      difficulty: QuizDifficulty;
      topic: LessonTopic;
      type: "bitstring";
      prompt: string;
      qiskitBitstring: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }
  | {
      id: string;
      difficulty: QuizDifficulty;
      topic: LessonTopic;
      type: "scenario";
      prompt: string;
      scenarioDetails: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    };

export interface QuizScoreRecord {
  id: string;
  difficulty: QuizDifficulty;
  score: number;
  total: number;
  percentage: number;
  completedAt: string;
}

export type FlashcardStatus = "known" | "needs_practice";

export interface ChallengeRecord {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

export interface AcademyProgress {
  completedLessons: number[];
  lastLessonSlug: string | null;
  flashcardStatus: Record<string, FlashcardStatus>;
  quizScores: QuizScoreRecord[];
  completedChallenges: string[];
}
