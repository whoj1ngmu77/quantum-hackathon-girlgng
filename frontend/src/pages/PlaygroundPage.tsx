import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { MathBlock } from "../components/MathBlock";
import { fetchProblemBundle } from "../services/api";
import type { ProblemBundle } from "../types/academy";
import { evaluateSchedulingBits } from "../utils/quboMath";

export function PlaygroundPage() {
  const [bundle, setBundle] = useState<ProblemBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bits, setBits] = useState<number[]>([1, 0, 0, 1, 1, 0]);
  const [loadPreset, setLoadPreset] = useState<[number, number, number]>([1, 1, 1]);

  const loadFromBackend = useCallback(async (loads: [number, number, number]) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProblemBundle({ loads });
      setBundle(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the TwinLite Python backend API."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFromBackend(loadPreset);
  }, [loadFromBackend, loadPreset]);

  const evaluation = useMemo(() => {
    if (!bundle) return null;
    return evaluateSchedulingBits(bits, bundle.problem, bundle.qubo);
  }, [bits, bundle]);

  const setJobPair = (jobIdx: number, x0: number, x1: number) => {
    setBits((prev) => {
      const next = [...prev];
      next[jobIdx * 2] = x0;
      next[jobIdx * 2 + 1] = x1;
      return next;
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div className="page-header">
        <div className="page-eyebrow">Experiment &bull; Live Backend Coefficients</div>
        <h1 className="page-title">QUBO Scheduling Playground</h1>
        <p className="page-lead">
          Toggle the 6 binary variables or pick worker assignments by job. All penalties, loads,
          and QUBO matrix costs are computed directly from the active{" "}
          <span className="mono">twinlite_qaoa</span> backend formulation.
        </p>
      </div>

      {loading && (
        <div className="card">Loading real problem coefficients from the Python QAOA backend...</div>
      )}

      {error && (
        <div
          className="card"
          role="alert"
          style={{ borderColor: "rgba(251, 113, 133, 0.5)", background: "rgba(251, 113, 133, 0.08)" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, color: "var(--rose)" }}>
            <AlertTriangle size={18} /> Backend Connection Required
          </div>
          <p style={{ margin: "0.5rem 0 1rem", color: "var(--text-secondary)" }}>
            {error} Start the JSON API with{" "}
            <code className="mono">.\.venv\Scripts\python.exe api\server.py</code> and retry.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => loadFromBackend(loadPreset)}
          >
            <RefreshCw size={15} /> Retry Backend
          </button>
        </div>
      )}

      {bundle && evaluation && (
        <>
          {/* Backend parameters + Workload presets */}
          <section className="card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <strong>Backend Formulation Parameters</strong>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.88rem", marginTop: 4 }}>
                  Job loads: <span className="mono">[{bundle.problem.job_loads.join(", ")}]</span>{" "}
                  &bull; Penalty A: <span className="mono">{bundle.problem.penalty_weight}</span>{" "}
                  &bull; Balance B: <span className="mono">{bundle.problem.balance_weight}</span>{" "}
                  &bull; Classical optimum:{" "}
                  <span className="mono">{bundle.classical.optimal_cost.toFixed(2)}</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className={`btn ${loadPreset[0] === 1 ? "btn-primary" : "btn-ghost"}`}
                  style={{ padding: "0.4rem 0.75rem", fontSize: "0.82rem" }}
                  onClick={() => setLoadPreset([1, 1, 1])}
                >
                  Unit Loads [1, 1, 1]
                </button>
                <button
                  type="button"
                  className={`btn ${loadPreset[0] === 2 ? "btn-primary" : "btn-ghost"}`}
                  style={{ padding: "0.4rem 0.75rem", fontSize: "0.82rem" }}
                  onClick={() => setLoadPreset([2, 1, 1])}
                >
                  Balanced Loads [2, 1, 1]
                </button>
              </div>
            </div>

            <MathBlock
              latex={`C(x) = ${bundle.problem.penalty_weight}\\sum_{i=0}^{2}(x_{i,0}+x_{i,1}-1)^2 + ${bundle.problem.balance_weight}(L_0 - L_1)^2`}
            />
          </section>

          <div className="grid-2">
            {/* Left: Interactive 6 variables & per-job worker picker */}
            <section className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Set 6 Binary Variables</h2>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: "0.3rem 0.6rem", fontSize: "0.78rem" }}
                    onClick={() => setBits([1, 0, 0, 1, 1, 0])}
                  >
                    Optimal 2/1
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: "0.3rem 0.6rem", fontSize: "0.78rem" }}
                    onClick={() => setBits([1, 0, 1, 0, 1, 0])}
                  >
                    Valid 3/0
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: "0.3rem 0.6rem", fontSize: "0.78rem" }}
                    onClick={() => setBits([0, 0, 1, 1, 1, 0])}
                  >
                    Broken Constraints
                  </button>
                </div>
              </div>

              {evaluation.jobConstraints.map((jc) => {
                const broken = jc.status !== "valid";
                return (
                  <div
                    key={jc.jobName}
                    style={{
                      padding: "0.9rem",
                      borderRadius: "var(--radius-md)",
                      background: broken ? "rgba(251, 113, 133, 0.08)" : "var(--bg-elevated)",
                      border: `1px solid ${
                        broken ? "rgba(251, 113, 133, 0.55)" : "rgba(52, 211, 153, 0.3)"
                      }`,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <div>
                        <strong>{jc.jobName}</strong>{" "}
                        <span style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
                          (load = {jc.load})
                        </span>
                      </div>
                      <span className={`badge ${broken ? "badge-rose" : "badge-emerald"}`}>
                        {jc.status === "valid"
                          ? `Assigned -> ${jc.assignedWorker}`
                          : jc.status === "unassigned"
                            ? `Broken: x_${jc.jobIndex},0 + x_${jc.jobIndex},1 = 0 (unassigned)`
                            : `Broken: x_${jc.jobIndex},0 + x_${jc.jobIndex},1 = 2 (double-assigned)`}
                      </span>
                    </div>

                    {/* Raw bit toggles */}
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <button
                        type="button"
                        className={`btn ${jc.x0 ? "btn-primary" : "btn-ghost"}`}
                        style={{ padding: "0.38rem 0.7rem", fontSize: "0.82rem" }}
                        onClick={() => setJobPair(jc.jobIndex, jc.x0 ? 0 : 1, jc.x1)}
                      >
                        x_{jc.jobIndex},0 ({bundle.problem.worker_names[0]}): {jc.x0}
                      </button>
                      <button
                        type="button"
                        className={`btn ${jc.x1 ? "btn-cyan" : "btn-ghost"}`}
                        style={{ padding: "0.38rem 0.7rem", fontSize: "0.82rem" }}
                        onClick={() => setJobPair(jc.jobIndex, jc.x0, jc.x1 ? 0 : 1)}
                      >
                        x_{jc.jobIndex},1 ({bundle.problem.worker_names[1]}): {jc.x1}
                      </button>
                      <span style={{ marginLeft: "auto", fontSize: "0.82rem", color: broken ? "var(--rose)" : "var(--text-muted)" }}>
                        Penalty: <strong className="mono">{jc.penaltyContribution.toFixed(1)}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: "0.85rem" }}>
                <span className="badge badge-violet mono">
                  Logical x: {evaluation.logicalBitstring}
                </span>
                <span className="badge badge-cyan mono">
                  Qiskit (q5..q0): {evaluation.qiskitBitstring}
                </span>
              </div>
            </section>

            {/* Right: Live loads, feasibility, penalties, total cost */}
            <section className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Live Cost &amp; Load Breakdown</h2>
                <span className={`badge ${evaluation.isFeasible ? "badge-emerald" : "badge-rose"}`}>
                  {evaluation.isFeasible ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  {evaluation.isFeasible ? "Feasible Schedule" : "Infeasible Schedule"}
                </span>
              </div>

              {/* Worker loads */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {bundle.problem.worker_names.map((worker) => {
                  const wLoad = evaluation.workerLoads[worker];
                  const maxLoad = bundle.problem.job_loads.reduce((a, b) => a + b, 0);
                  const pct = maxLoad > 0 ? Math.min(100, Math.round((wLoad / maxLoad) * 100)) : 0;
                  return (
                    <div key={worker}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem", marginBottom: 4 }}>
                        <strong>{worker}</strong>
                        <span className="mono">{wLoad.toFixed(1)} load units</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cost breakdown */}
              <div className="grid-2">
                <div style={{ padding: "0.85rem", borderRadius: 10, background: "var(--bg-elevated)" }}>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    Constraint Penalties
                  </div>
                  <div
                    className="mono"
                    style={{
                      fontSize: "1.3rem",
                      fontWeight: 800,
                      color: evaluation.assignmentPenalty > 0 ? "var(--rose)" : "var(--emerald)",
                    }}
                  >
                    {evaluation.assignmentPenalty.toFixed(2)}
                  </div>
                </div>

                <div style={{ padding: "0.85rem", borderRadius: 10, background: "var(--bg-elevated)" }}>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    Balance Objective B(L0-L1)&sup2;
                  </div>
                  <div className="mono" style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--cyan)" }}>
                    {evaluation.balanceObjective.toFixed(2)}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    Imbalance |L0 - L1| = {evaluation.workloadImbalance.toFixed(1)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: "1rem",
                  borderRadius: 12,
                  background: "linear-gradient(135deg, rgba(139, 92, 246, 0.16), rgba(34, 211, 238, 0.12))",
                  border: "1px solid var(--border-accent)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    Total QUBO Cost (c_0 + x^T Q x)
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    Classical optimal cost: {bundle.classical.optimal_cost.toFixed(2)}
                  </div>
                </div>
                <div className="mono" style={{ fontSize: "1.75rem", fontWeight: 800 }}>
                  {evaluation.quboMatrixCost.toFixed(2)}
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
