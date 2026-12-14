"""Tests for the TwinLite JSON API wrapper around twinlite_qaoa."""

import http.client
import json
import threading

from api.server import create_server


def test_api_health_problem_and_run_qaoa():
    server = create_server("127.0.0.1", 0)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    try:
        conn = http.client.HTTPConnection("127.0.0.1", port, timeout=15)
        conn.request("GET", "/api/health")
        res = conn.getresponse()
        assert res.status == 200
        health = json.loads(res.read().decode("utf-8"))
        assert health["status"] == "ok"
        assert health["module"] == "twinlite_qaoa"

        conn.request("GET", "/api/problem")
        res = conn.getresponse()
        assert res.status == 200
        prob = json.loads(res.read().decode("utf-8"))
        assert prob["problem"]["num_jobs"] == 3
        assert prob["problem"]["num_workers"] == 2
        assert prob["problem"]["num_variables"] == 6
        assert prob["circuit"]["num_qubits"] == 6
        assert prob["classical"]["optimal_cost"] == 1.0

        body = json.dumps({"reps": 1, "opt_shots": 256, "final_shots": 512, "maxiter": 30})
        conn.request(
            "POST",
            "/api/run-qaoa",
            body=body,
            headers={"Content-Type": "application/json"},
        )
        res = conn.getresponse()
        assert res.status == 200
        qaoa_res = json.loads(res.read().decode("utf-8"))
        assert qaoa_res["qaoa"]["final_shots"] == 512
        assert sum(qaoa_res["qaoa"]["measurement_counts"].values()) == 512
        assert qaoa_res["comparison"]["best_valid_qaoa_cost"] == 1.0
        conn.close()
    finally:
        server.shutdown()
        server.server_close()
