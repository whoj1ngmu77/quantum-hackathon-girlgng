"""End-to-end tests for QAOA circuit, Aer execution, COBYLA optimization, metrics, and JSON."""

import json
import pytest

from twinlite_qaoa import (
    QaoaConfig,
    SchedulingProblem,
    build_qaoa_circuit,
    build_scheduling_qubo,
    qubo_to_ising,
    solve_and_export,
)


def test_qaoa_circuit_structure():
    problem = SchedulingProblem()
    qubo = build_scheduling_qubo(problem)
    ising = qubo_to_ising(qubo)
    qc, gamma, beta = build_qaoa_circuit(ising, reps=1, measure=True)

    assert qc.num_qubits == 6
    assert qc.num_clbits == 6
    assert len(gamma) == 1
    assert len(beta) == 1
    ops = qc.count_ops()
    assert ops.get("h", 0) == 6
    assert ops.get("rx", 0) == 6
    assert ops.get("rzz", 0) > 0
    assert ops.get("measure", 0) == 6


def test_end_to_end_qaoa_pipeline_and_json_export(tmp_path):
    output_file = tmp_path / "twinlite_results.json"
    config = QaoaConfig(reps=1, opt_shots=512, final_shots=2048, maxiter=60, seed=42)
    payload = solve_and_export(
        problem=SchedulingProblem(),
        qaoa_config=config,
        output_path=output_file,
    )

    assert output_file.exists()
    loaded = json.loads(output_file.read_text(encoding="utf-8"))

    assert loaded["problem"]["num_jobs"] == 3
    assert loaded["problem"]["num_workers"] == 2
    assert loaded["classical"]["optimal_cost"] == pytest.approx(1.0)
    assert loaded["qaoa"]["final_shots"] == 2048
    assert sum(loaded["qaoa"]["measurement_counts"].values()) == 2048

    comp = loaded["comparison"]
    assert 0.0 < comp["feasibility_rate"] <= 1.0
    assert comp["feasible_shots"] + comp["infeasible_shots"] == 2048
    assert comp["best_valid_qaoa_cost"] == pytest.approx(1.0)
    assert comp["optimality_gap"]["best_valid_absolute_gap"] == pytest.approx(0.0)
    assert comp["optimal_sample_probability"] > 0.0
