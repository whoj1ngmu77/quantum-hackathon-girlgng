function formatBytes(bytes) {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ResultsPanel({
  result,
  activeView,
  onSwitchView,
  loadTimes,
}) {
  if (!result) {
    return (
      <section className="card">
        <h2>3. Original vs. Optimised Comparison</h2>
        <p className="muted">
          Run <strong>Inspect &amp; Optimise Model</strong> to compare file sizes, geometry stats, load times, and shareable asset URLs.
        </p>
      </section>
    );
  }

  const before = result.inspection?.before || {};
  const after = result.inspection?.after || {};

  return (
    <section className="card">
      <div className="viewer-header">
        <h2>3. Original vs. Optimised Comparison</h2>
        <span className="badge">
          {result.reduction_percent >= 0
            ? `-${result.reduction_percent}% size`
            : `+${Math.abs(result.reduction_percent)}% size`}
        </span>
      </div>

      {result.isDemoMock && (
        <p className="status-warn">
          Demo preview mode (backend offline — sample comparison shown; start FastAPI on port 8000 for live compression).
        </p>
      )}

      <div className="toggle-row">
        <button
          type="button"
          className={`toggle-btn ${activeView === "original" ? "toggle-active" : ""}`}
          onClick={() => onSwitchView("original")}
        >
          View Original
        </button>
        <button
          type="button"
          className={`toggle-btn ${activeView === "optimised" ? "toggle-active" : ""}`}
          onClick={() => onSwitchView("optimised")}
          disabled={!result.optimised_url}
        >
          View Optimised
        </button>
      </div>

      <div className="metrics-table-wrap">
        <table className="metrics-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th>Original</th>
              <th>Optimised</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>File size</td>
              <td>{formatBytes(result.original_bytes)}</td>
              <td><strong>{formatBytes(result.optimised_bytes)}</strong></td>
            </tr>
            <tr>
              <td>Triangles</td>
              <td>{before.triangle_count?.toLocaleString() ?? "—"}</td>
              <td>{after.triangle_count?.toLocaleString() ?? "—"}</td>
            </tr>
            <tr>
              <td>Vertices</td>
              <td>{before.vertex_count?.toLocaleString() ?? "—"}</td>
              <td>{after.vertex_count?.toLocaleString() ?? "—"}</td>
            </tr>
            <tr>
              <td>Textures</td>
              <td>{before.texture_count ?? "—"}</td>
              <td>{after.texture_count ?? "—"}</td>
            </tr>
            <tr>
              <td>Viewer load time</td>
              <td>{loadTimes.original != null ? `${loadTimes.original} ms` : "—"}</td>
              <td>{loadTimes.optimised != null ? `${loadTimes.optimised} ms` : "—"}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="delivery-box">
        <div className="muted">
          Processing time: <strong>{result.processing_time_ms} ms</strong> • Storage mode:{" "}
          <strong>{result.storage_mode}</strong>
        </div>

        {result.optimised_url && (
          <div className="url-row">
            <span className="muted">Shareable URL: </span>
            <a href={result.optimised_url} target="_blank" rel="noreferrer">
              {result.optimised_url}
            </a>
          </div>
        )}

        {result.limitation && (
          <p className="status-warn" style={{ marginBottom: 0 }}>
            Note: {result.limitation}
          </p>
        )}
      </div>
    </section>
  );
}
