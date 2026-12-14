import type { ProblemConfig, QuboModelData } from "../types/academy";

export interface JobConstraintStatus {
  jobName: string;
  jobIndex: number;
  load: number;
  x0: number;
  x1: number;
  sum: number;
  status: "valid" | "unassigned" | "double_assigned";
  assignedWorker: string | null;
  penaltyContribution: number;
}

export interface PlaygroundEvaluation {
  logicalBits: number[];
  logicalBitstring: string;
  qiskitBitstring: string;
  isFeasible: boolean;
  jobConstraints: JobConstraintStatus[];
  workerLoads: Record<string, number>;
  workloadImbalance: number;
  assignmentPenalty: number;
  balanceObjective: number;
  directTotalCost: number;
  quboMatrixCost: number;
}

/**
 * Evaluates a 6-bit binary configuration using the exact ProblemConfig and
 * QuboModelData returned by the twinlite_qaoa Python backend.
 */
export function evaluateSchedulingBits(
  bits: number[],
  problem: ProblemConfig,
  qubo: QuboModelData
): PlaygroundEvaluation {
  if (bits.length !== problem.num_variables) {
    throw new Error(`Expected ${problem.num_variables} binary variables, received ${bits.length}.`);
  }

  const normalized = bits.map((b) => (b ? 1 : 0));
  const workerLoads: Record<string, number> = {};
  for (const worker of problem.worker_names) {
    workerLoads[worker] = 0;
  }

  const jobConstraints: JobConstraintStatus[] = [];
  let assignmentPenalty = 0;

  for (let i = 0; i < problem.num_jobs; i += 1) {
    const idx0 = i * problem.num_workers;
    const idx1 = i * problem.num_workers + 1;
    const x0 = normalized[idx0];
    const x1 = normalized[idx1];
    const sum = x0 + x1;
    const load = problem.job_loads[i];
    const jobName = problem.job_names[i];

    workerLoads[problem.worker_names[0]] += x0 * load;
    workerLoads[problem.worker_names[1]] += x1 * load;

    const penaltyContribution = problem.penalty_weight * Math.pow(sum - 1, 2);
    assignmentPenalty += penaltyContribution;

    let status: JobConstraintStatus["status"] = "valid";
    let assignedWorker: string | null = null;
    if (sum === 0) {
      status = "unassigned";
    } else if (sum > 1) {
      status = "double_assigned";
    } else {
      assignedWorker = x0 === 1 ? problem.worker_names[0] : problem.worker_names[1];
    }

    jobConstraints.push({
      jobName,
      jobIndex: i,
      load,
      x0,
      x1,
      sum,
      status,
      assignedWorker,
      penaltyContribution,
    });
  }

  const l0 = workerLoads[problem.worker_names[0]];
  const l1 = workerLoads[problem.worker_names[1]];
  const workloadImbalance = Math.abs(l0 - l1);
  const balanceObjective = problem.balance_weight * Math.pow(l0 - l1, 2);
  const directTotalCost = assignmentPenalty + balanceObjective;

  // Evaluate x^T Q x + offset using the backend's exact QUBO matrix
  let quboMatrixCost = qubo.offset;
  for (let r = 0; r < qubo.num_variables; r += 1) {
    for (let c = 0; c < qubo.num_variables; c += 1) {
      quboMatrixCost += normalized[r] * qubo.matrix[r][c] * normalized[c];
    }
  }

  return {
    logicalBits: normalized,
    logicalBitstring: normalized.join(""),
    qiskitBitstring: [...normalized].reverse().join(""),
    isFeasible: jobConstraints.every((jc) => jc.status === "valid"),
    jobConstraints,
    workerLoads,
    workloadImbalance,
    assignmentPenalty,
    balanceObjective,
    directTotalCost,
    quboMatrixCost,
  };
}
