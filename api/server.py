"""Minimal JSON API wrapping twinlite_qaoa for TwinLite Quantum Academy."""

from __future__ import annotations

import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from twinlite_qaoa import (
    QaoaConfig,
    SchedulingProblem,
    build_qaoa_circuit,
    build_scheduling_qubo,
    qubo_to_ising,
    solve_and_export,
    solve_exact_classical,
)


def _extract_circuit_spec(ising, reps: int = 1) -> dict[str, Any]:
    """Build a serializable gate-by-gate description directly from Qiskit circuit."""
    qc, _gamma, _beta = build_qaoa_circuit(ising, reps=reps, measure=True)

    gates: list[dict[str, Any]] = []
    current_layer = 0
    stage = "hadamard"

    for inst in qc.data:
        name = inst.operation.name
        qubits = [qc.find_bit(q).index for q in inst.qubits]
        clbits = [qc.find_bit(c).index for c in inst.clbits]

        if name == "barrier":
            if stage == "hadamard":
                stage = "cost"
            elif stage == "cost":
                stage = "mixer"
            elif stage == "mixer":
                if current_layer + 1 < reps:
                    current_layer += 1
                    stage = "cost"
                else:
                    stage = "measurement"
            continue

        # In build_qaoa_circuit, hadamards come before first barrier, then cost -> barrier -> mixer
        gate_stage = stage
        if name == "h":
            gate_stage = "hadamard"
        elif name in ("rz", "rzz"):
            gate_stage = "cost"
        elif name == "rx":
            gate_stage = "mixer"
        elif name == "measure":
            gate_stage = "measurement"

        params = [str(p) for p in inst.operation.params]
        gates.append(
            {
                "gate": name,
                "qubits": qubits,
                "clbits": clbits,
                "layer": current_layer if gate_stage in ("cost", "mixer") else None,
                "stage": gate_stage,
                "params": params,
            }
        )

    return {
        "num_qubits": qc.num_qubits,
        "num_clbits": qc.num_clbits,
        "reps": reps,
        "circuit_depth": int(qc.depth()),
        "gate_counts": {str(k): int(v) for k, v in qc.count_ops().items()},
        "gates": gates,
    }


def _problem_from_payload(data: dict[str, Any]) -> SchedulingProblem:
    loads = data.get("loads", [1.0, 1.0, 1.0])
    penalty_weight = data.get("penalty_weight", None)
    balance_weight = float(data.get("balance_weight", 1.0))
    return SchedulingProblem.from_loads(
        job_loads=[float(x) for x in loads],
        penalty_weight=float(penalty_weight) if penalty_weight is not None else None,
        balance_weight=balance_weight,
    )


def get_problem_bundle(data: dict[str, Any] | None = None) -> dict[str, Any]:
    """Return exact problem, QUBO, Ising, classical solution, and Qiskit circuit spec."""
    payload = data or {}
    problem = _problem_from_payload(payload)
    reps = int(payload.get("reps", 1))
    qubo = build_scheduling_qubo(problem)
    ising = qubo_to_ising(qubo)
    classical = solve_exact_classical(problem, qubo=qubo)
    circuit_spec = _extract_circuit_spec(ising, reps=reps)

    return {
        "problem": {
            "num_jobs": problem.num_jobs,
            "num_workers": problem.num_workers,
            "num_variables": problem.num_variables,
            "job_names": list(problem.job_names),
            "worker_names": list(problem.worker_names),
            "job_loads": [float(w) for w in problem.job_loads],
            "penalty_weight": float(problem.penalty_weight),
            "balance_weight": float(problem.balance_weight),
            "variable_names": list(problem.variable_names),
        },
        "qubo": qubo.to_dict(),
        "ising": ising.to_dict(),
        "classical": classical.to_dict(),
        "circuit": circuit_spec,
    }


def run_qaoa_from_payload(data: dict[str, Any] | None = None) -> dict[str, Any]:
    """Execute the real twinlite_qaoa Qiskit Aer + COBYLA pipeline."""
    payload = data or {}
    problem = _problem_from_payload(payload)
    reps = int(payload.get("reps", 1))
    opt_shots = int(payload.get("opt_shots", 1024))
    final_shots = int(payload.get("final_shots", 4096))
    maxiter = int(payload.get("maxiter", 100))
    seed = int(payload.get("seed", 42))
    initial_gamma = payload.get("initial_gamma")
    initial_beta = payload.get("initial_beta")

    config = QaoaConfig(
        reps=reps,
        opt_shots=opt_shots,
        final_shots=final_shots,
        maxiter=maxiter,
        seed=seed,
        initial_gamma=tuple(float(x) for x in initial_gamma) if initial_gamma else None,
        initial_beta=tuple(float(x) for x in initial_beta) if initial_beta else None,
    )
    result = solve_and_export(problem=problem, qaoa_config=config, output_path=None)
    ising = qubo_to_ising(build_scheduling_qubo(problem))
    result["circuit"] = _extract_circuit_spec(ising, reps=reps)
    return result


class TwinLiteApiHandler(BaseHTTPRequestHandler):
    """Lightweight JSON HTTP handler for TwinLite Quantum Academy."""

    def _send_json(self, status_code: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        if not raw.strip():
            return {}
        parsed = json.loads(raw)
        if not isinstance(parsed, dict):
            raise ValueError("JSON request body must be an object.")
        return parsed

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        try:
            if path == "/api/health":
                self._send_json(
                    200,
                    {"status": "ok", "module": "twinlite_qaoa", "backend": "qiskit_aer"},
                )
            elif path == "/api/problem":
                self._send_json(200, get_problem_bundle())
            else:
                self._send_json(404, {"error": f"Unknown endpoint: {path}"})
        except Exception as exc:  # pragma: no cover - defensive HTTP boundary
            self._send_json(500, {"error": str(exc)})

    def do_POST(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        try:
            body = self._read_json_body()
            if path == "/api/problem":
                self._send_json(200, get_problem_bundle(body))
            elif path == "/api/run-qaoa":
                self._send_json(200, run_qaoa_from_payload(body))
            else:
                self._send_json(404, {"error": f"Unknown endpoint: {path}"})
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
        except Exception as exc:  # pragma: no cover - defensive HTTP boundary
            self._send_json(500, {"error": str(exc)})

    def log_message(self, format: str, *args: Any) -> None:
        return


def create_server(host: str = "127.0.0.1", port: int = 8000) -> ThreadingHTTPServer:
    return ThreadingHTTPServer((host, port), TwinLiteApiHandler)


def main() -> None:
    import argparse

    parser = argparse.ArgumentParser(description="TwinLite Quantum Academy JSON API server.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()

    server = create_server(host=args.host, port=args.port)
    print(f"TwinLite QAOA JSON API listening on http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
