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

  const orig = result.original || {};
  const opt = result.optimized || {};
  const warnings = Array.isArray(result.warnings) ? result.warnings : [];

  return (
    <section className="card">
      <div className="viewer-header">
        <h2>3. Original vs. Optimised Comparison</h2>
        <span className="badge">
          {result.reduction_pct >= 0
            ? `-${result.reduction_pct}% size`
            : `+${Math.abs(result.reduction_pct)}% size`}
        </span>
      </div>

      {result.isDemoMock && (
        <p className="status-warn">
          Demo preview mode (backend offline — sample shape shown; start Member 2 backend on port 3001 for live compression).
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
          disabled={!opt.url}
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
              <td>{formatBytes(orig.bytes)}</td>
              <td><strong>{formatBytes(opt.bytes)}</strong></td>
            </tr>
            <tr>
              <td>Triangles</td>
              <td>{orig.triangles?.toLocaleString() ?? "—"}</td>
              <td>{opt.triangles?.toLocaleString() ?? "—"}</td>
            </tr>
            <tr>
              <td>Vertices</td>
              <td>{orig.vertices?.toLocaleString() ?? "—"}</td>
              <td>{opt.vertices?.toLocaleString() ?? "—"}</td>
            </tr>
            <tr>
              <td>Textures</td>
              <td>{orig.textures ?? "—"}</td>
              <td>{opt.textures ?? "—"}</td>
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
          Compression: <strong>{result.compression || "meshopt"}</strong> • Processing:{" "}
          <strong>{result.processing_ms} ms</strong> • Storage: <strong>{result.storage}</strong>
        </div>

        {opt.url && (
          <div className="url-row">
            <span className="muted">Optimised URL: </span>
            <a href={opt.url} target="_blank" rel="noreferrer">
              {opt.url}
            </a>
          </div>
        )}

        {orig.url && (
          <div className="url-row">
            <span className="muted">Original URL: </span>
            <a href={orig.url} target="_blank" rel="noreferrer">
              {orig.url}
            </a>
          </div>
        )}

        {warnings.length > 0 && (
          <div style={{ marginTop: "8px" }}>
            {warnings.map((w, idx) => (
              <p key={idx} className="status-warn" style={{ margin: "4px 0 0" }}>
                Note: {w}
              </p>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
