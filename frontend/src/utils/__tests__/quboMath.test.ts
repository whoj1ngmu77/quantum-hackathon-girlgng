import { describe, expect, it } from "vitest";
import type { ProblemConfig, QuboModelData } from "../../types/academy";
import { evaluateSchedulingBits } from "../quboMath";

const BACKEND_PROBLEM: ProblemConfig = {
  num_jobs: 3,
  num_workers: 2,
  num_variables: 6,
  job_names: ["job_1", "job_2", "job_3"],
  worker_names: ["worker_1", "worker_2"],
  job_loads: [1.0, 1.0, 1.0],
  penalty_weight: 10.0,
  balance_weight: 1.0,
  variable_names: [
    "job_1_on_worker_1",
    "job_1_on_worker_2",
    "job_2_on_worker_1",
    "job_2_on_worker_2",
    "job_3_on_worker_1",
    "job_3_on_worker_2",
  ],
};

const BACKEND_QUBO: QuboModelData = {
  num_variables: 6,
  variable_names: BACKEND_PROBLEM.variable_names,
  offset: 30.0,
  linear: [-9.0, -9.0, -9.0, -9.0, -9.0, -9.0],
  quadratic: {},
  matrix: [
    [-9, 9, 1, -1, 1, -1],
    [9, -9, -1, 1, -1, 1],
    [1, -1, -9, 9, 1, -1],
    [-1, 1, 9, -9, -1, 1],
    [1, -1, 1, -1, -9, 9],
    [-1, 1, -1, 1, 9, -9],
  ],
};

describe("quboMath", () => {
  it("evaluates feasible 2/1 schedule identically via direct formula and QUBO matrix", () => {
    const res = evaluateSchedulingBits([1, 0, 0, 1, 1, 0], BACKEND_PROBLEM, BACKEND_QUBO);
    expect(res.isFeasible).toBe(true);
    expect(res.qiskitBitstring).toBe("011001");
    expect(res.workerLoads).toEqual({ worker_1: 2, worker_2: 1 });
    expect(res.workloadImbalance).toBe(1);
    expect(res.assignmentPenalty).toBe(0);
    expect(res.balanceObjective).toBe(1);
    expect(res.directTotalCost).toBe(1);
    expect(res.quboMatrixCost).toBe(1);
  });

  it("detects unassigned and double-assigned constraint violations", () => {
    const res = evaluateSchedulingBits([0, 0, 1, 1, 1, 0], BACKEND_PROBLEM, BACKEND_QUBO);
    expect(res.isFeasible).toBe(false);
    expect(res.jobConstraints[0].status).toBe("unassigned");
    expect(res.jobConstraints[1].status).toBe("double_assigned");
    expect(res.jobConstraints[2].status).toBe("valid");
    // 2 broken jobs * penalty 10 = 20; loads w1=2, w2=1 -> imbalance 1 => total 21
    expect(res.assignmentPenalty).toBe(20);
    expect(res.directTotalCost).toBe(21);
    expect(res.quboMatrixCost).toBe(21);
  });
});
