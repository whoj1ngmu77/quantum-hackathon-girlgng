import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Play, RefreshCw, XCircle } from "lucide-react";
import { useAcademy } from "../context/AcademyContext";
import { runQaoaSimulation } from "../services/api";
import type { QaoaRunPayload } from "../types/academy";

export function GuidedLabPage() {
  const { markLabRunCompleted } = useAcademy();
  const [loads, setLoads] = useState<[number, number, number]>([1, 1, 1]);
  const [reps, setReps] = useState(1);
  const [finalShots, setFinalShots] = useState(4096);
  const [maxiter, setMaxiter] = useState(100);
  const [seed, setSeed] = useState(42);

  const [result, setResult] = useState<QaoaRunPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const executeSimulation = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await runQaoaSimulation({
        loads,
        reps,
        opt_shots: 1024,
        final_shots: finalShots,
        maxiter,
        seed,
      });
      setResult(payload);
      markLabRunCompleted();
    } catch (err) {
      setResult(null);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to execute QAOA simulation on the Python backend."
      );
    } finally {
      setLoading(false);
    }
  }, [loads, reps, finalShots, maxiter, seed, markLabRunCompleted]);

  useEffect(() => {
    executeSimulation();
  }, [executeSimulation]);

  const maxShotCount = result
    ? Math.max(...result.qaoa.top_decoded_measurements.map((m) => m.shots ?? 0), 1)
    : 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div className="page-header">
        <div className="page-eyebrow">Guided Lab &bull; Real Qiskit Aer + COBYLA Backend</div>
        <h1 className="page-title">Live TwinLite QAOA Lab</h1>
        <p className="page-lead">
          Execute <span className="mono">twinlite_qaoa</span> via the JSON API, inspect real{" "}
          <span className="mono">AerSimulator</span> measurement histograms, and compare against
          exact classical brute force over all 64 states.
        </p>
      </div>

      {/* Simulation controls */}
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-end" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.84rem" }}>
            <span>Job Loads</span>
            <select
              value={loads.join(",")}
              onChange={(e) => {
                const parts = e.target.value.split(",").map(Number) as [number, number, number];
                setLoads(parts);
              }}
              style={{
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "0.48rem 0.7rem",
              }}
            >
              <option value="1,1,1">Unit Loads [1, 1, 1]</option>
              <option value="2,1,1">Balanced Loads [2, 1, 1]</option>
              <option value="3,2,1">Skewed Loads [3, 2, 1]</option>
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.84rem" }}>
            <span>QAOA Depth (reps p)</span>
            <select
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
              style={{
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "0.48rem 0.7rem",
              }}
            >
              <option value={1}>p = 1 (2 angles)</option>
              <option value={2}>p = 2 (4 angles)</option>
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.84rem" }}>
            <span>Final Aer Shots</span>
            <select
              value={finalShots}
              onChange={(e) => setFinalShots(Number(e.target.value))}
              style={{
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "0.48rem 0.7rem",
              }}
            >
              <option value={1024}>1,024 shots</option>
              <option value={2048}>2,048 shots</option>
              <option value={4096}>4,096 shots</option>
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.84rem" }}>
            <span>COBYLA Maxiter</span>
            <input
              type="number"
              min={20}
              max={250}
              value={maxiter}
              onChange={(e) => setMaxiter(Math.max(20, Math.min(250, Number(e.target.value) || 100)))}
              style={{
                width: 100,
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "0.45rem 0.65rem",
              }}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.84rem" }}>
            <span>Aer Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 42)}
              style={{
                width: 90,
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "0.45rem 0.65rem",
              }}
            />
          </label>

          <button
            type="button"
            className="btn btn-primary"
            disabled={loading}
            onClick={executeSimulation}
          >
            <Play size={15} /> {loading ? "Running Qiskit Aer..." : "Run Real QAOA"}
          </button>
        </div>
      </section>

      {/* Loading state */}
      {loading && (
        <div className="card" role="status" aria-live="polite">
          <strong>Running COBYLA optimization and Qiskit Aer sampling...</strong>
          <p style={{ margin: "0.4rem 0 0", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Executing parameterized 6-qubit QAOA circuits on the Python backend. No placeholder
            numbers are shown while waiting.
          </p>
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div
          className="card"
          role="alert"
          style={{ borderColor: "rgba(251, 113, 133, 0.55)", background: "rgba(251, 113, 133, 0.08)" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--rose)", fontWeight: 700 }}>
            <AlertTriangle size={18} /> Backend Simulation Failed
          </div>
          <p style={{ margin: "0.5rem 0 1rem", color: "var(--text-secondary)" }}>
            {error}. Ensure the Python JSON API is running (
            <code className="mono">.\.venv\Scripts\python.exe api\server.py</code>) and click Retry.
          </p>
          <button type="button" className="btn btn-primary" onClick={executeSimulation}>
            <RefreshCw size={15} /> Retry Simulation
          </button>
        </div>
      )}

      {/* Success state (real backend data) */}
      {result && !loading && (
        <>
          {/* Optimized gamma & beta + Feasibility vs Infeasible */}
          <section className="grid-4">
            <div className="card">
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Optimized &gamma; / &beta;</div>
              <div className="mono" style={{ fontSize: "0.98rem", fontWeight: 700, marginTop: 6 }}>
                &gamma;: [{result.qaoa.optimal_gamma.map((g) => g.toFixed(4)).join(", ")}]
              </div>
              <div className="mono" style={{ fontSize: "0.98rem", fontWeight: 700, color: "var(--cyan)" }}>
                &beta;: [{result.qaoa.optimal_beta.map((b) => b.toFixed(4)).join(", ")}]
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: 6 }}>
                COBYLA evals: {result.qaoa.optimizer.num_function_evals} (
                {result.qaoa.optimization_runtime_seconds.toFixed(2)}s)
              </div>
            </div>

            <div className="card">
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Feasible vs Infeasible</div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--emerald)", marginTop: 4 }}>
                {(result.comparison.feasibility_rate * 100).toFixed(2)}%
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                {result.comparison.feasible_shots} feasible / {result.comparison.infeasible_shots}{" "}
                infeasible ({result.comparison.total_shots} shots)
              </div>
            </div>

            <div className="card">
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Optimal Hit Rate</div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--cyan)", marginTop: 4 }}>
                {(result.comparison.optimal_sample_probability * 100).toFixed(2)}%
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                {result.comparison.optimal_sample_shots} shots hit exact classical optimum (
                {result.comparison.classical_optima_discovered_count}/
                {result.comparison.classical_optima_total_count} optima found)
              </div>
            </div>

            <div className="card">
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Best-Valid Optimality Gap</div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--violet-soft)", marginTop: 4 }}>
                {result.comparison.optimality_gap.best_valid_absolute_gap !== null
                  ? result.comparison.optimality_gap.best_valid_absolute_gap.toFixed(4)
                  : "N/A"}
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                Best valid QAOA:{" "}
                {result.comparison.best_valid_qaoa_cost?.toFixed(2) ?? "None"} vs Classical:{" "}
                {result.classical.optimal_cost.toFixed(2)}
              </div>
            </div>
          </section>

          {/* QAOA vs Classical Comparison */}
          <section className="grid-2">
            <div className="card">
              <h2 style={{ margin: "0 0 0.9rem", fontSize: "1.15rem" }}>
                Best Valid QAOA vs Exact Classical Solution
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ padding: "0.85rem", borderRadius: 10, background: "var(--bg-elevated)" }}>
                  <div style={{ fontSize: "0.8rem", color: "var(--cyan)", fontWeight: 700 }}>
                    Exact Classical Brute Force (all {result.classical.total_states} states)
                  </div>
                  <div style={{ marginTop: 4, fontSize: "0.9rem" }}>
                    Optimal QUBO cost: <strong className="mono">{result.classical.optimal_cost.toFixed(2)}</strong>{" "}
                    &bull; Imbalance: <strong className="mono">{result.classical.optimal_imbalance.toFixed(2)}</strong>
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 4 }}>
                    Representative:{" "}
                    <span className="mono">
                      {result.classical.representative_schedule.qiskit_bitstring}
                    </span>{" "}
                    &rarr;{" "}
                    {Object.entries(result.classical.representative_schedule.job_to_worker)
                      .map(([j, w]) => `${j}:${w}`)
                      .join(", ")}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: 4 }}>
                    Runtime: {(result.classical.runtime_seconds * 1000).toFixed(2)} ms
                  </div>
                </div>

                <div style={{ padding: "0.85rem", borderRadius: 10, background: "var(--bg-elevated)" }}>
                  <div style={{ fontSize: "0.8rem", color: "var(--violet-soft)", fontWeight: 700 }}>
                    QAOA (Qiskit Aer {result.qaoa.final_shots} shots)
                  </div>
                  {result.comparison.best_valid_qaoa_schedule ? (
                    <>
                      <div style={{ marginTop: 4, fontSize: "0.9rem" }}>
                        Best valid cost:{" "}
                        <strong className="mono">
                          {result.comparison.best_valid_qaoa_cost?.toFixed(2)}
                        </strong>{" "}
                        &bull; Sampled mean (all):{" "}
                        <strong className="mono">{result.qaoa.sampled_mean_cost.toFixed(2)}</strong>
                      </div>
                      <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 4 }}>
                        Best valid shot:{" "}
                        <span className="mono">
                          {result.comparison.best_valid_qaoa_schedule.qiskit_bitstring}
                        </span>{" "}
                        &rarr;{" "}
                        {Object.entries(result.comparison.best_valid_qaoa_schedule.job_to_worker)
                          .map(([j, w]) => `${j}:${w}`)
                          .join(", ")}
                      </div>
                    </>
                  ) : (
                    <div style={{ color: "var(--rose)", marginTop: 4 }}>
                      No feasible shots were sampled in this run.
                    </div>
                  )}
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: 4 }}>
                    Mean-valid gap:{" "}
                    {result.comparison.optimality_gap.mean_valid_cost_absolute_gap?.toFixed(4) ?? "N/A"}{" "}
                    &bull; Mean-all gap:{" "}
                    {result.comparison.optimality_gap.mean_cost_absolute_gap.toFixed(4)}
                  </div>
                </div>
              </div>
            </div>

            {/* Workflow & Scope Limits */}
            <div className="card">
              <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.15rem", display: "flex", alignItems: "center", gap: 8 }}>
                <Info size={18} color="var(--cyan)" /> Backend Workflow &amp; Experiment Limits
              </h2>
              <ol style={{ margin: "0 0 0.85rem", paddingLeft: "1.2rem", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                <li>
                  <strong>QUBO &rarr; Ising:</strong> Converts {result.problem.num_jobs} jobs &times;{" "}
                  {result.problem.num_workers} workers into a 6-qubit Ising operator.
                </li>
                <li>
                  <strong>COBYLA + Aer:</strong> Runs {result.qaoa.optimizer.num_function_evals} shot-based
                  evaluations to tune &gamma; and &beta;.
                </li>
                <li>
                  <strong>Sampling &amp; Decoding:</strong> Measures {result.qaoa.final_shots} shots on{" "}
                  <span className="mono">AerSimulator</span> and reverses Qiskit bitstrings.
                </li>
                <li>
                  <strong>Classical Benchmark:</strong> Compares against all 64 exact states.
                </li>
              </ol>
              <div className="analogy-box" style={{ margin: 0 }}>
                <strong>Honest Scope:</strong> For 6 variables (64 states), classical brute force takes
                milliseconds and is exact. This experiment demonstrates the real hybrid QAOA pipeline
                on an ideal local simulator—it does <em>not</em> claim quantum computational advantage.
              </div>
            </div>
          </section>

          {/* Measurement Histogram */}
          <section className="card">
            <h2 style={{ margin: "0 0 0.35rem", fontSize: "1.15rem" }}>
              Aer Measurement Histogram (Top {result.qaoa.top_decoded_measurements.length} Bitstrings)
            </h2>
            <p style={{ margin: "0 0 1rem", color: "var(--text-muted)", fontSize: "0.86rem" }}>
              Green bars are feasible schedules; rose bars break at least one single-worker constraint.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
              {result.qaoa.top_decoded_measurements.map((item) => {
                const shots = item.shots ?? 0;
                const widthPct = Math.round((shots / maxShotCount) * 100);
                const isOptimal =
                  item.is_feasible &&
                  Math.abs(item.qubo_cost - result.classical.optimal_cost) <= 1e-9;

                return (
                  <div
                    key={item.qiskit_bitstring}
                    style={{
                      padding: "0.6rem 0.8rem",
                      borderRadius: 10,
                      background: "var(--bg-elevated)",
                      border: `1px solid ${
                        isOptimal
                          ? "rgba(52, 211, 153, 0.45)"
                          : item.is_feasible
                            ? "rgba(34, 211, 238, 0.28)"
                            : "rgba(251, 113, 133, 0.28)"
                      }`,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 8,
                        marginBottom: 6,
                        fontSize: "0.85rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        {item.is_feasible ? (
                          <CheckCircle2 size={14} color="var(--emerald)" />
                        ) : (
                          <XCircle size={14} color="var(--rose)" />
                        )}
                        <strong className="mono">{item.qiskit_bitstring}</strong>
                        <span className="badge badge-violet">Cost: {item.qubo_cost.toFixed(1)}</span>
                        {isOptimal && <span className="badge badge-emerald">Optimal</span>}
                        {!item.is_feasible && (
                          <span className="badge badge-rose">Infeasible</span>
                        )}
                      </div>
                      <span className="mono">
                        {shots} shots ({((item.probability ?? 0) * 100).toFixed(2)}%)
                      </span>
                    </div>

                    <div className="progress-track" style={{ marginBottom: 6 }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${widthPct}%`,
                          background: item.is_feasible
                            ? "linear-gradient(90deg, var(--emerald), var(--cyan))"
                            : "linear-gradient(90deg, var(--rose), var(--amber))",
                        }}
                      />
                    </div>

                    <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                      {item.is_feasible
                        ? `Assignments: ${Object.entries(item.job_to_worker)
                            .map(([j, w]) => `${j}->${w}`)
                            .join(", ")} | Loads: ${Object.entries(item.worker_loads)
                            .map(([w, l]) => `${w}=${l}`)
                            .join(", ")}`
                        : `Violations: ${item.violations.join("; ")}`}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
