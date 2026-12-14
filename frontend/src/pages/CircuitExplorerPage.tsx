import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { fetchProblemBundle } from "../services/api";
import type { CircuitGateSpec, ProblemBundle } from "../types/academy";

type StageKey = "hadamard" | "cost" | "mixer" | "measurement";

const STAGE_META: Array<{ key: StageKey; label: string; summary: string }> = [
  {
    key: "hadamard",
    label: "1. Hadamard Layer",
    summary: "Prepares |+>^6 so all 64 binary schedules begin with equal amplitude 1/8.",
  },
  {
    key: "cost",
    label: "2. Cost Unitary U_C(gamma)",
    summary: "Applies RZZ(2*gamma*J_ij) gates (and RZ if h_i != 0) to phase-tag schedules by energy.",
  },
  {
    key: "mixer",
    label: "3. Mixer Unitary U_B(beta)",
    summary: "Applies RX(2*beta) to all 6 qubits so phase tags interfere into amplitude peaks.",
  },
  {
    key: "measurement",
    label: "4. Measurement",
    summary: "Collapses each qubit q0..q5 into classical bits c0..c5 (displayed q5..q0 in Qiskit).",
  },
];

function explainGate(
  gate: CircuitGateSpec,
  bundle: ProblemBundle,
  gamma: number,
  beta: number
): { title: string; role: string; angleText: string } {
  const varNames = bundle.problem.variable_names;
  const qLabels = gate.qubits.map((q) => `q${q} (${varNames[q]})`).join(" & ");

  if (gate.gate === "h") {
    return {
      title: `Hadamard Gate on ${qLabels}`,
      role: "Puts this qubit into an equal 50/50 superposition (|0> + |1>)/sqrt(2), allowing the circuit to explore both worker assignments in parallel.",
      angleText: "Fixed unitary (no variational angle)",
    };
  }
  if (gate.gate === "rzz") {
    const [qA, qB] = gate.qubits;
    const key = `${Math.min(qA, qB)},${Math.max(qA, qB)}`;
    const jVal = bundle.ising.couplings[key] ?? 0;
    const theta = 2 * gamma * jVal;
    const sameJob = Math.floor(qA / 2) === Math.floor(qB / 2);
    return {
      title: `Two-Qubit Cost Coupling RZZ on ${qLabels}`,
      role: sameJob
        ? `Encodes the intra-job constraint penalty between ${varNames[qA]} and ${varNames[qB]} (J_${key} = ${jVal}).`
        : `Encodes the cross-job workload balance coupling between ${varNames[qA]} and ${varNames[qB]} (J_${key} = ${jVal}).`,
      angleText: `2 * gamma * J_${key} = 2 * ${gamma.toFixed(2)} * (${jVal}) = ${theta.toFixed(3)} rad`,
    };
  }
  if (gate.gate === "rz") {
    const q = gate.qubits[0];
    const hVal = bundle.ising.local_fields[q] ?? 0;
    return {
      title: `Single-Qubit Cost Rotation RZ on ${qLabels}`,
      role: `Applies local Ising field bias h_${q} = ${hVal} to shift phase on |1> vs |0>.`,
      angleText: `2 * gamma * h_${q} = ${(2 * gamma * hVal).toFixed(3)} rad`,
    };
  }
  if (gate.gate === "rx") {
    return {
      title: `Transverse-Field Mixer RX on ${qLabels}`,
      role: "Rotates the qubit around the X axis so phase differences created by the Cost unitary interfere constructively on low-cost states.",
      angleText: `2 * beta = 2 * ${beta.toFixed(2)} = ${(2 * beta).toFixed(3)} rad`,
    };
  }
  return {
    title: `Z-Basis Measurement on ${qLabels}`,
    role: "Projects this qubit onto classical bit c" + gate.clbits[0] + " (0 or 1). Qiskit displays c5..c0, which TwinLite reverses to recover logical variable order.",
    angleText: "Projective measurement",
  };
}

export function CircuitExplorerPage() {
  const [bundle, setBundle] = useState<ProblemBundle | null>(null);
  const [reps, setReps] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [selectedGateIdx, setSelectedGateIdx] = useState<number | null>(null);
  const [gamma, setGamma] = useState(0.5);
  const [beta, setBeta] = useState(0.45);

  const loadCircuit = useCallback(async (depth: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProblemBundle({ reps: depth });
      setBundle(data);
      setSelectedGateIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch Qiskit circuit.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCircuit(reps);
  }, [loadCircuit, reps]);

  const activeStage = STAGE_META[activeStageIdx].key;

  const gateColumns = useMemo(() => {
    if (!bundle) return [];
    // Group gates sequentially into columns that don't share qubits within the same stage
    const cols: Array<{ stage: StageKey; gates: Array<{ gate: CircuitGateSpec; globalIdx: number }> }> = [];
    bundle.circuit.gates.forEach((gate, globalIdx) => {
      const lastCol = cols[cols.length - 1];
      const usedQubits = new Set(lastCol?.gates.flatMap((g) => g.gate.qubits) ?? []);
      const overlaps = gate.qubits.some((q) => usedQubits.has(q));
      if (lastCol && lastCol.stage === gate.stage && !overlaps && gate.gate !== "rzz") {
        lastCol.gates.push({ gate, globalIdx });
      } else {
        cols.push({ stage: gate.stage, gates: [{ gate, globalIdx }] });
      }
    });
    return cols;
  }, [bundle]);

  const selectedGate =
    bundle && selectedGateIdx !== null ? bundle.circuit.gates[selectedGateIdx] : null;
  const gateExplanation =
    bundle && selectedGate ? explainGate(selectedGate, bundle, gamma, beta) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div className="page-header">
        <div className="page-eyebrow">Experiment &bull; Real Qiskit Circuit Structure</div>
        <h1 className="page-title">6-Qubit QAOA Circuit Explorer</h1>
        <p className="page-lead">
          Step through TwinLite&apos;s exact Qiskit circuit structure (
          <span className="mono">build_qaoa_circuit</span>) and click any gate to inspect its role
          and parameterized angle.
        </p>
      </div>

      {loading && <div className="card">Loading Qiskit circuit specification from backend...</div>}

      {error && (
        <div className="card" role="alert" style={{ borderColor: "rgba(251, 113, 133, 0.5)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--rose)", fontWeight: 700 }}>
            <AlertTriangle size={18} /> Unable to load circuit from backend
          </div>
          <p style={{ color: "var(--text-secondary)" }}>
            {error} Start <code className="mono">.\.venv\Scripts\python.exe api\server.py</code> and retry.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => loadCircuit(reps)}>
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      )}

      {bundle && (
        <>
          {/* Controls: Stepper + Depth + Parameter Preview */}
          <section className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {STAGE_META.map((st, idx) => (
                  <button
                    key={st.key}
                    type="button"
                    className={`btn ${activeStageIdx === idx ? "btn-primary" : "btn-ghost"}`}
                    style={{ padding: "0.45rem 0.75rem", fontSize: "0.84rem" }}
                    onClick={() => setActiveStageIdx(idx)}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>Depth p:</span>
                {[1, 2].map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`btn ${reps === r ? "btn-cyan" : "btn-ghost"}`}
                    style={{ padding: "0.35rem 0.7rem", fontSize: "0.82rem" }}
                    onClick={() => setReps(r)}
                  >
                    p = {r}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: "0.8rem 1rem",
                borderRadius: 10,
                background: "var(--bg-elevated)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <div>
                <strong style={{ color: "var(--cyan)" }}>{STAGE_META[activeStageIdx].label}:</strong>{" "}
                <span style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                  {STAGE_META[activeStageIdx].summary}
                </span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: "0.35rem 0.65rem" }}
                  disabled={activeStageIdx === 0}
                  onClick={() => setActiveStageIdx((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft size={16} /> Prev
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: "0.35rem 0.65rem" }}
                  disabled={activeStageIdx === STAGE_META.length - 1}
                  onClick={() => setActiveStageIdx((i) => Math.min(STAGE_META.length - 1, i + 1))}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label style={{ fontSize: "0.84rem", display: "block" }}>
                  Preview &gamma; angle: <span className="mono">{gamma.toFixed(2)} rad</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={3.14}
                  step={0.05}
                  value={gamma}
                  onChange={(e) => setGamma(Number(e.target.value))}
                  style={{ width: "100%" }}
                  aria-label="Preview gamma angle"
                />
              </div>
              <div>
                <label style={{ fontSize: "0.84rem", display: "block" }}>
                  Preview &beta; angle: <span className="mono">{beta.toFixed(2)} rad</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={1.57}
                  step={0.05}
                  value={beta}
                  onChange={(e) => setBeta(Number(e.target.value))}
                  style={{ width: "100%" }}
                  aria-label="Preview beta angle"
                />
              </div>
            </div>
          </section>

          {/* Circuit Diagram Grid */}
          <section className="card" style={{ overflowX: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: "1.1rem" }}>
                Qubit Wires ({bundle.circuit.num_qubits} qubits &bull; depth{" "}
                {bundle.circuit.circuit_depth})
              </h2>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {Object.entries(bundle.circuit.gate_counts).map(([gName, count]) => (
                  <span key={gName} className="badge badge-violet mono">
                    {gName}: {count}
                  </span>
                ))}
              </div>
            </div>

            <div
              style={{
                minWidth: Math.max(680, gateColumns.length * 56 + 170),
                display: "flex",
                flexDirection: "column",
                gap: 10,
                padding: "0.5rem 0",
              }}
            >
              {Array.from({ length: bundle.circuit.num_qubits }, (_, qubit) => (
                <div
                  key={qubit}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    position: "relative",
                  }}
                >
                  <div
                    className="mono"
                    style={{
                      width: 155,
                      flexShrink: 0,
                      fontSize: "0.76rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    q{qubit} ({bundle.problem.variable_names[qubit]})
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      flex: 1,
                      padding: "4px 6px",
                      borderRadius: 6,
                      background:
                        "linear-gradient(180deg, transparent 48%, rgba(148,163,184,0.28) 49%, rgba(148,163,184,0.28) 51%, transparent 52%)",
                    }}
                  >
                    {gateColumns.map((col, colIdx) => {
                      const match = col.gates.find((g) => g.gate.qubits.includes(qubit));
                      const isStageActive = col.stage === activeStage;
                      if (!match) {
                        return <div key={colIdx} style={{ width: 44, height: 34, flexShrink: 0 }} />;
                      }

                      const { gate, globalIdx } = match;
                      const isSelected = selectedGateIdx === globalIdx;

                      let bg = "var(--bg-elevated)";
                      let border = "var(--border-subtle)";
                      let label = gate.gate.toUpperCase();
                      if (gate.gate === "h") {
                        bg = "rgba(139, 92, 246, 0.25)";
                        border = "var(--violet)";
                      } else if (gate.gate === "rzz" || gate.gate === "rz") {
                        bg = "rgba(34, 211, 238, 0.2)";
                        border = "var(--cyan)";
                        label = gate.gate === "rzz" ? `ZZ(${gate.qubits.join(",")})` : "RZ";
                      } else if (gate.gate === "rx") {
                        bg = "rgba(52, 211, 153, 0.2)";
                        border = "var(--emerald)";
                        label = "RX";
                      } else if (gate.gate === "measure") {
                        bg = "rgba(251, 191, 36, 0.18)";
                        border = "var(--amber)";
                        label = `M->c${gate.clbits[0]}`;
                      }

                      return (
                        <button
                          key={colIdx}
                          type="button"
                          onClick={() => setSelectedGateIdx(globalIdx)}
                          aria-label={`Inspect ${gate.gate} gate on qubits ${gate.qubits.join(",")}`}
                          className="mono"
                          style={{
                            width: 44,
                            height: 34,
                            flexShrink: 0,
                            borderRadius: 6,
                            background: bg,
                            border: `${isSelected ? 2 : 1}px solid ${
                              isSelected ? "#ffffff" : border
                            }`,
                            color: "var(--text-primary)",
                            fontSize: "0.66rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            opacity: isStageActive ? 1 : 0.42,
                            transform: isSelected ? "scale(1.06)" : undefined,
                          }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Gate Inspector */}
          {gateExplanation && (
            <section className="card" style={{ borderColor: "var(--border-accent)" }}>
              <div className="badge badge-cyan" style={{ marginBottom: 8 }}>
                Gate Inspector
              </div>
              <h3 style={{ margin: "0 0 0.4rem" }}>{gateExplanation.title}</h3>
              <p style={{ margin: "0 0 0.5rem", color: "var(--text-secondary)" }}>
                {gateExplanation.role}
              </p>
              <div className="mono" style={{ fontSize: "0.86rem", color: "var(--cyan)" }}>
                Parameter formula: {gateExplanation.angleText}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
