import { useMemo, useState } from "react";
import type { LessonWidgetType } from "../types/academy";

interface Props {
  type: LessonWidgetType;
}

export function LessonInteractiveWidget({ type }: Props) {
  // 1. Classical vs Quantum
  const [nQubits, setNQubits] = useState(6);

  // 2. Superposition
  const [thetaDeg, setThetaDeg] = useState(90);
  const [phaseDeg, setPhaseDeg] = useState(0);

  // 3. Measurement collapse
  const [shotHistory, setShotHistory] = useState<Record<string, number>>({
    "011001": 0,
    "100110": 0,
    "010110": 0,
    "000000": 0,
  });
  const [lastShot, setLastShot] = useState<string | null>(null);

  // 4. Binary assignment
  const [bits, setBits] = useState<number[]>([1, 0, 0, 1, 1, 0]);

  // 5. QUBO penalty slider
  const [penaltyA, setPenaltyA] = useState(4.0);

  // 6. Ising spin flip
  const [spinBits, setSpinBits] = useState<number[]>([1, 0, 0, 1, 1, 0]);

  // 7 & 10. Stepper states
  const [qaoaStep, setQaoaStep] = useState(0);
  const [loopStep, setLoopStep] = useState(0);

  // 8. Cost vs Mixer toggle
  const [circuitMode, setCircuitMode] = useState<"hadamard" | "cost_only" | "cost_and_mixer">(
    "cost_and_mixer"
  );

  // 9. Gamma / Beta sliders
  const [gammaVal, setGammaVal] = useState(0.55);
  const [betaVal, setBetaVal] = useState(0.45);

  const isingSummary = useMemo(() => {
    const a = 10.0;
    const b = 1.0;
    let penalty = 0;
    let l0 = 0;
    let l1 = 0;
    for (let i = 0; i < 3; i += 1) {
      const x0 = spinBits[i * 2];
      const x1 = spinBits[i * 2 + 1];
      penalty += a * Math.pow(x0 + x1 - 1, 2);
      l0 += x0;
      l1 += x1;
    }
    const quboCost = penalty + b * Math.pow(l0 - l1, 2);
    const spins = spinBits.map((bit) => 1 - 2 * bit);
    // Exact Ising verification for unit loads with A=10, B=1:
    // (10/2)*(1+z0z1) ... + (1/4)*(sum (z_{i,1}-z_{i,0}))^2
    let isingEnergy = 0;
    for (let i = 0; i < 3; i += 1) {
      isingEnergy += (a / 2) * (1 + spins[i * 2] * spins[i * 2 + 1]);
    }
    const spinDiff =
      spins[1] - spins[0] + (spins[3] - spins[2]) + (spins[5] - spins[4]);
    isingEnergy += (b / 4) * spinDiff * spinDiff;
    return { quboCost, isingEnergy, spins };
  }, [spinBits]);

  if (type === "classical-vs-quantum") {
    const states = Math.pow(2, nQubits);
    return (
      <div>
        <label style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>
          Binary decision variables (n): <span className="mono">{nQubits}</span>
        </label>
        <input
          type="range"
          min={1}
          max={10}
          value={nQubits}
          onChange={(e) => setNQubits(Number(e.target.value))}
          style={{ width: "100%" }}
          aria-label="Number of binary decision variables"
        />
        <div className="grid-2" style={{ marginTop: 12 }}>
          <div style={{ padding: "0.85rem", borderRadius: 10, background: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>Classical Register</div>
            <div style={{ fontSize: "1.25rem", fontWeight: 700 }}>1 state at a time</div>
            <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              Requires up to {states.toLocaleString()} sequential checks
            </div>
          </div>
          <div style={{ padding: "0.85rem", borderRadius: 10, background: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--cyan)", fontSize: "0.8rem" }}>Quantum Superposition</div>
            <div style={{ fontSize: "1.25rem", fontWeight: 700 }}>{states.toLocaleString()} amplitudes</div>
            <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              {nQubits === 6
                ? "Exact match to TwinLite (3 jobs x 2 workers)"
                : "Measurement still yields 1 bitstring per shot"}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === "bloch-superposition") {
    const rad = (thetaDeg * Math.PI) / 180;
    const alpha = Math.cos(rad / 2);
    const betaMag = Math.sin(rad / 2);
    const p0 = Math.round(alpha * alpha * 100);
    const p1 = 100 - p0;
    return (
      <div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <button type="button" className="btn btn-ghost" onClick={() => setThetaDeg(0)}>
            |0&rang;
          </button>
          <button type="button" className="btn btn-cyan" onClick={() => setThetaDeg(90)}>
            H|0&rang; = |+&rang; (50/50)
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setThetaDeg(180)}>
            |1&rang;
          </button>
        </div>
        <label style={{ display: "block", fontSize: "0.88rem" }}>
          Mixing angle &theta;: <span className="mono">{thetaDeg}&deg;</span>
        </label>
        <input
          type="range"
          min={0}
          max={180}
          value={thetaDeg}
          onChange={(e) => setThetaDeg(Number(e.target.value))}
          style={{ width: "100%", marginBottom: 8 }}
          aria-label="Superposition mixing angle theta"
        />
        <label style={{ display: "block", fontSize: "0.88rem" }}>
          Relative phase &phi;: <span className="mono">{phaseDeg}&deg;</span>
        </label>
        <input
          type="range"
          min={0}
          max={360}
          step={15}
          value={phaseDeg}
          onChange={(e) => setPhaseDeg(Number(e.target.value))}
          style={{ width: "100%" }}
          aria-label="Relative phase angle phi"
        />
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="mono" style={{ fontSize: "0.82rem", color: "var(--cyan)" }}>
            State: {alpha.toFixed(2)}|0&rang; + e^(i{phaseDeg}&deg;) {betaMag.toFixed(2)}|1&rang;
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem" }}>
              <span>P(|0&rang;)</span>
              <span className="mono">{p0}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${p0}%` }} />
            </div>
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem" }}>
              <span>P(|1&rang;)</span>
              <span className="mono">{p1}%</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${p1}%`, background: "linear-gradient(90deg, var(--cyan), var(--emerald))" }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === "measurement-collapse") {
    const weights: Array<[string, number, string]> = [
      ["011001", 0.42, "Optimal (2/1 split, cost 1)"],
      ["100110", 0.34, "Optimal (1/2 split, cost 1)"],
      ["010110", 0.14, "Valid unbalanced (cost 9)"],
      ["000000", 0.1, "Infeasible (all unassigned)"],
    ];
    const sampleShots = (n: number) => {
      const next = { ...shotHistory };
      let latest = lastShot;
      for (let s = 0; s < n; s += 1) {
        const r = Math.random();
        let acc = 0;
        for (const [bstr, p] of weights) {
          acc += p;
          if (r <= acc) {
            next[bstr] = (next[bstr] ?? 0) + 1;
            latest = bstr;
            break;
          }
        }
      }
      setShotHistory(next);
      setLastShot(latest);
    };
    const total = Object.values(shotHistory).reduce((a, b) => a + b, 0);

    return (
      <div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <button type="button" className="btn btn-primary" onClick={() => sampleShots(1)}>
            Sample 1 Shot
          </button>
          <button type="button" className="btn btn-cyan" onClick={() => sampleShots(100)}>
            Sample 100 Shots
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setShotHistory({ "011001": 0, "100110": 0, "010110": 0, "000000": 0 });
              setLastShot(null);
            }}
          >
            Reset
          </button>
        </div>
        {lastShot && (
          <div style={{ marginBottom: 10, fontSize: "0.88rem" }}>
            Latest collapsed bitstring: <span className="badge badge-cyan mono">{lastShot}</span>{" "}
            (total shots: {total})
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {weights.map(([bstr, , label]) => {
            const count = shotHistory[bstr] ?? 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={bstr}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem" }}>
                  <span>
                    <strong className="mono">{bstr}</strong> &mdash; {label}
                  </span>
                  <span className="mono">
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (type === "binary-assignment") {
    let w1 = 0;
    let w2 = 0;
    let feasible = true;
    for (let i = 0; i < 3; i += 1) {
      const x0 = bits[i * 2];
      const x1 = bits[i * 2 + 1];
      w1 += x0;
      w2 += x1;
      if (x0 + x1 !== 1) feasible = false;
    }
    const qiskitStr = [...bits].reverse().join("");
    return (
      <div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[0, 1, 2].map((jobIdx) => {
            const x0 = bits[jobIdx * 2];
            const x1 = bits[jobIdx * 2 + 1];
            const valid = x0 + x1 === 1;
            return (
              <div
                key={jobIdx}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.6rem 0.8rem",
                  borderRadius: 8,
                  background: "var(--bg-elevated)",
                  border: `1px solid ${valid ? "rgba(52,211,153,0.35)" : "rgba(251,113,133,0.45)"}`,
                }}
              >
                <strong>Job {jobIdx + 1}</strong>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className={`btn ${x0 ? "btn-primary" : "btn-ghost"}`}
                    style={{ padding: "0.35rem 0.65rem", fontSize: "0.8rem" }}
                    onClick={() => {
                      const next = [...bits];
                      next[jobIdx * 2] = x0 ? 0 : 1;
                      setBits(next);
                    }}
                  >
                    x_{jobIdx + 1},1 = {x0}
                  </button>
                  <button
                    type="button"
                    className={`btn ${x1 ? "btn-cyan" : "btn-ghost"}`}
                    style={{ padding: "0.35rem 0.65rem", fontSize: "0.8rem" }}
                    onClick={() => {
                      const next = [...bits];
                      next[jobIdx * 2 + 1] = x1 ? 0 : 1;
                      setBits(next);
                    }}
                  >
                    x_{jobIdx + 1},2 = {x1}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <span className={`badge ${feasible ? "badge-emerald" : "badge-rose"}`}>
            {feasible ? "Feasible Schedule" : "Infeasible (Constraint Broken)"}
          </span>
          <span className="badge badge-violet mono">Qiskit: {qiskitStr}</span>
          <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            Loads: Worker 1 = {w1}, Worker 2 = {w2}
          </span>
        </div>
      </div>
    );
  }

  if (type === "qubo-penalty") {
    const validOptimalCost = 1.0;
    const validUnbalancedCost = 9.0;
    const invalidAllZeroCost = 3 * penaltyA;
    const penaltySafe = invalidAllZeroCost > validOptimalCost;
    return (
      <div>
        <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
          Penalty Weight A: <span className="mono">{penaltyA.toFixed(1)}</span> (B = 1.0)
        </label>
        <input
          type="range"
          min={0.1}
          max={12}
          step={0.1}
          value={penaltyA}
          onChange={(e) => setPenaltyA(Number(e.target.value))}
          style={{ width: "100%" }}
          aria-label="QUBO penalty weight A"
        />
        <div className="grid-3" style={{ marginTop: 12 }}>
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--emerald)" }}>Valid 2/1 Split</div>
            <div className="mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
              {validOptimalCost.toFixed(1)}
            </div>
          </div>
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--cyan)" }}>Valid 3/0 Split</div>
            <div className="mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
              {validUnbalancedCost.toFixed(1)}
            </div>
          </div>
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--rose)" }}>Invalid 000000</div>
            <div className="mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
              {invalidAllZeroCost.toFixed(1)}
            </div>
          </div>
        </div>
        <div style={{ marginTop: 10 }}>
          <span className={`badge ${penaltySafe ? "badge-emerald" : "badge-rose"}`}>
            {penaltySafe
              ? "Safe: valid 2/1 split beats unassigned state"
              : "Broken: unassigned state beats valid schedule! Raise A."}
          </span>
        </div>
      </div>
    );
  }

  if (type === "ising-spin-flip") {
    return (
      <div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
          {spinBits.map((bit, idx) => (
            <button
              key={idx}
              type="button"
              className={`btn ${bit ? "btn-cyan" : "btn-ghost"}`}
              style={{ padding: "0.45rem 0.7rem", fontSize: "0.82rem" }}
              onClick={() => {
                const next = [...spinBits];
                next[idx] = bit ? 0 : 1;
                setSpinBits(next);
              }}
            >
              q{idx}: x={bit} / z={1 - 2 * bit > 0 ? "+1" : "-1"}
            </button>
          ))}
        </div>
        <div className="grid-2">
          <div style={{ padding: "0.8rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>QUBO Cost C(x)</div>
            <div className="mono" style={{ fontSize: "1.3rem", fontWeight: 700 }}>
              {isingSummary.quboCost.toFixed(2)}
            </div>
          </div>
          <div style={{ padding: "0.8rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
            <div style={{ fontSize: "0.8rem", color: "var(--cyan)" }}>Ising Energy &lang;H_C&rang;</div>
            <div className="mono" style={{ fontSize: "1.3rem", fontWeight: 700 }}>
              {isingSummary.isingEnergy.toFixed(2)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === "qaoa-pipeline") {
    const stages = [
      {
        name: "1. Hadamard Layer",
        desc: "Applies H to all 6 qubits -> uniform 1/64 probability over all 64 schedules.",
      },
      {
        name: "2. Cost Unitary U_C(gamma)",
        desc: "Applies 15 RZZ(2*gamma*J_ij) gates -> tags each bitstring with a phase proportional to its QUBO cost.",
      },
      {
        name: "3. Mixer Unitary U_B(beta)",
        desc: "Applies 6 RX(2*beta) gates -> creates interference so low-cost feasible schedules gain amplitude.",
      },
      {
        name: "4. Measurement",
        desc: "Samples 4,096 shots on Qiskit Aer and decodes each 6-bit outcome into worker assignments.",
      },
    ];
    return (
      <div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
          {stages.map((s, idx) => (
            <button
              key={s.name}
              type="button"
              className={`btn ${qaoaStep === idx ? "btn-primary" : "btn-ghost"}`}
              style={{ padding: "0.45rem 0.75rem", fontSize: "0.82rem" }}
              onClick={() => setQaoaStep(idx)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div style={{ padding: "0.9rem", borderRadius: 10, background: "var(--bg-elevated)" }}>
          <strong>{stages[qaoaStep].name}</strong>
          <p style={{ margin: "0.35rem 0 0", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            {stages[qaoaStep].desc}
          </p>
        </div>
      </div>
    );
  }

  if (type === "cost-mixer-tug") {
    const data =
      circuitMode === "cost_and_mixer"
        ? { optimalProb: "48–61%", infeasibleProb: "~30%", note: "Interference focuses probability onto valid 2/1 schedules." }
        : {
            optimalProb: "9.38% (6/64)",
            infeasibleProb: "87.5% (56/64)",
            note: "Without a non-zero RX mixer, probabilities stay flat at uniform 1/64 per state!",
          };
    return (
      <div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <button
            type="button"
            className={`btn ${circuitMode === "hadamard" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setCircuitMode("hadamard")}
          >
            Hadamard Only
          </button>
          <button
            type="button"
            className={`btn ${circuitMode === "cost_only" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setCircuitMode("cost_only")}
          >
            Cost Only (beta = 0)
          </button>
          <button
            type="button"
            className={`btn ${circuitMode === "cost_and_mixer" ? "btn-cyan" : "btn-ghost"}`}
            onClick={() => setCircuitMode("cost_and_mixer")}
          >
            Cost + Mixer (beta &gt; 0)
          </button>
        </div>
        <div className="grid-2">
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
            <div style={{ fontSize: "0.8rem", color: "var(--emerald)" }}>Optimal Share (6 states)</div>
            <div className="mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>{data.optimalProb}</div>
          </div>
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
            <div style={{ fontSize: "0.8rem", color: "var(--rose)" }}>Infeasible Share (56 states)</div>
            <div className="mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>{data.infeasibleProb}</div>
          </div>
        </div>
        <p style={{ margin: "0.75rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          {data.note}
        </p>
      </div>
    );
  }

  if (type === "gamma-beta-landscape") {
    // Pedagogical 1-layer interference response curve inspired by CUDA-Q interactive widget
    const distFromBasin = Math.hypot(gammaVal - 0.5, betaVal - 0.45);
    const estFeasible = Math.max(0.125, Math.min(0.74, 0.72 * Math.exp(-2.2 * distFromBasin * distFromBasin)));
    const estCost = 1.0 + (1 - estFeasible) * 24.0;
    return (
      <div>
        <label style={{ display: "block", fontSize: "0.88rem" }}>
          Cost angle &gamma;: <span className="mono">{gammaVal.toFixed(2)} rad</span>
        </label>
        <input
          type="range"
          min={0}
          max={3.14}
          step={0.05}
          value={gammaVal}
          onChange={(e) => setGammaVal(Number(e.target.value))}
          style={{ width: "100%", marginBottom: 8 }}
          aria-label="QAOA gamma parameter"
        />
        <label style={{ display: "block", fontSize: "0.88rem" }}>
          Mixer angle &beta;: <span className="mono">{betaVal.toFixed(2)} rad</span>
        </label>
        <input
          type="range"
          min={0}
          max={1.57}
          step={0.05}
          value={betaVal}
          onChange={(e) => setBetaVal(Number(e.target.value))}
          style={{ width: "100%" }}
          aria-label="QAOA beta parameter"
        />
        <div className="grid-2" style={{ marginTop: 12 }}>
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--cyan)" }}>Illustrative Expected Cost</div>
            <div className="mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>{estCost.toFixed(2)}</div>
          </div>
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--emerald)" }}>Illustrative Feasible Rate</div>
            <div className="mono" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
              {Math.round(estFeasible * 100)}%
            </div>
          </div>
        </div>
      </div>
    );
  }

  // hybrid-loop-stepper
  const steps = [
    "1. Classical Guess: Initialize gamma_0 = 0.5, beta_0 = 0.45.",
    "2. Aer Execution: Bind parameters into the 6-qubit circuit and sample 1,024 shots.",
    "3. Cost Evaluation: Decode each bitstring and average its QUBO cost.",
    "4. COBYLA Update: Adjust (gamma, beta) without gradients to lower expected cost.",
    "5. Final Benchmark: Sample 4,096 shots and compare optimality gap vs exact brute force.",
  ];
  return (
    <div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {steps.map((_, idx) => (
          <button
            key={idx}
            type="button"
            className={`btn ${loopStep === idx ? "btn-primary" : "btn-ghost"}`}
            style={{ padding: "0.4rem 0.7rem", fontSize: "0.82rem" }}
            onClick={() => setLoopStep(idx)}
          >
            Step {idx + 1}
          </button>
        ))}
      </div>
      <div style={{ padding: "0.85rem", borderRadius: 8, background: "var(--bg-elevated)" }}>
        {steps[loopStep]}
      </div>
    </div>
  );
}
