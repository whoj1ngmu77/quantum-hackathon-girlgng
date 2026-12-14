import type { ProblemBundle, QaoaRunPayload } from "../types/academy";

export interface RunQaoaRequest {
  loads?: number[];
  penalty_weight?: number | null;
  balance_weight?: number;
  reps?: number;
  opt_shots?: number;
  final_shots?: number;
  maxiter?: number;
  seed?: number;
}

async function handleJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Invalid JSON from backend (HTTP ${res.status}).`);
  }

  if (!res.ok) {
    const errMsg =
      parsed && typeof parsed === "object" && "error" in parsed
        ? String((parsed as { error: unknown }).error)
        : `Backend request failed with HTTP ${res.status}.`;
    throw new Error(errMsg);
  }

  return parsed as T;
}

const QAOA_API_BASE = (import.meta.env.VITE_QAOA_API_URL || "").replace(/\/+$/, "");

export async function fetchProblemBundle(
  params?: Pick<RunQaoaRequest, "loads" | "penalty_weight" | "balance_weight" | "reps">
): Promise<ProblemBundle> {
  const res = await fetch(`${QAOA_API_BASE}/api/problem`, {
    method: params ? "POST" : "GET",
    headers: params ? { "Content-Type": "application/json" } : undefined,
    body: params ? JSON.stringify(params) : undefined,
  });
  return handleJsonResponse<ProblemBundle>(res);
}

export async function runQaoaSimulation(params: RunQaoaRequest): Promise<QaoaRunPayload> {
  const res = await fetch(`${QAOA_API_BASE}/api/run-qaoa`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return handleJsonResponse<QaoaRunPayload>(res);
}
