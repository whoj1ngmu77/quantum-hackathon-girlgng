import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const ASSET_API_BASE = (
  import.meta.env.VITE_ASSET_API_URL ||
  import.meta.env.VITE_API_URL ||
  "https://twinlite-backend.onrender.com"
).replace(/\/+$/, "");

const DEMO_GLB_URL =
  "https://lckymlgkoabksjhtmmns.supabase.co/storage/v1/object/public/twinlite-assets/2bf726cb-bd46-47ee-8ad6-efe46ad0e895/original.glb";

interface AssetStats {
  url: string;
  bytes: number;
  triangles: number;
  vertices: number;
  textures: number;
}

interface ProcessResult {
  id: string;
  original: AssetStats;
  optimized: AssetStats;
  reduction_pct: number;
  processing_ms: number;
  compression: string;
  storage: string;
  warnings: string[];
}

interface ComponentCost {
  index: number;
  name: string;
  triangles: number;
  high_detail_bytes: number;
  low_detail_bytes: number;
}

function formatBytes(bytes?: number | null): string {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ViewerCanvas({
  modelUrl,
  onLoadMeasured,
}: {
  modelUrl: string;
  onLoadMeasured: (elapsedMs: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [loadMs, setLoadMs] = useState<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !modelUrl) return;

    let disposed = false;
    let animId = 0;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05282a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.01, 1000);
    camera.position.set(2.5, 1.8, 2.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    scene.add(new THREE.HemisphereLight(0x6ec6ca, 0x055b5c, 1.0));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xccabdb, 0.9);
    fillLight.position.set(-5, 3, -4);
    scene.add(fillLight);

    scene.add(new THREE.GridHelper(10, 10, 0x08979d, 0x055b5c));

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);
    loader.setMeshoptDecoder(MeshoptDecoder);

    const startTime = performance.now();

    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        scene.add(root);

        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        root.position.sub(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const dist = maxDim * 1.65;
        camera.position.set(dist, dist * 0.7, dist);
        camera.near = Math.max(maxDim / 1000, 0.001);
        camera.far = Math.max(maxDim * 100, 100);
        camera.updateProjectionMatrix();

        controls.target.set(0, 0, 0);
        controls.update();

        const elapsed = Math.round(performance.now() - startTime);
        setLoadMs(elapsed);
        setStatus("ready");
        onLoadMeasured(elapsed);
      },
      undefined,
      (err) => {
        if (disposed) return;
        const msg = err instanceof Error ? err.message : "Failed to load GLB model.";
        setErrorMsg(msg);
        setStatus("error");
      }
    );

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const animate = () => {
      if (disposed) return;
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.dispose();
      dracoLoader.dispose();
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [modelUrl, onLoadMeasured]);

  return (
    <div>
      <div
        ref={containerRef}
        style={{
          width: "100%",
          height: 390,
          borderRadius: "10px",
          overflow: "hidden",
          border: "1px solid var(--border-subtle)",
        }}
      />
      <div style={{ marginTop: "0.6rem", fontSize: "0.86rem" }}>
        {status === "loading" && <span style={{ color: "var(--text-muted)" }}>Loading 3D geometry...</span>}
        {status === "ready" && (
          <span style={{ color: "var(--cyan)" }}>
            Rendered in {loadMs} ms &bull; Drag to orbit, scroll to zoom
          </span>
        )}
        {status === "error" && <span style={{ color: "var(--rose)" }}>{errorMsg}</span>}
      </div>
    </div>
  );
}

export function OptimizerPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localUrl, setLocalUrl] = useState("");
  const [compression, setCompression] = useState<"meshopt" | "draco">("meshopt");
  const [maxTextureSize, setMaxTextureSize] = useState("2048");
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [components, setComponents] = useState<ComponentCost[]>([]);
  const [activeView, setActiveView] = useState<"original" | "optimised">("original");
  const [loadTimes, setLoadTimes] = useState<{ original: number | null; optimised: number | null }>({
    original: null,
    optimised: null,
  });
  const [loadingDemo, setLoadingDemo] = useState(false);

  useEffect(() => {
    fetch(`${ASSET_API_BASE}/api/health`).catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [localUrl]);

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    setError("");
    setStatusMessage("Loading AntiqueCamera.glb demo model...");
    try {
      const resp = await fetch(DEMO_GLB_URL);
      if (!resp.ok) throw new Error(`Demo fetch failed (HTTP ${resp.status})`);
      const blob = await resp.blob();
      const demoFile = new File([blob], "AntiqueCamera.glb", { type: "model/gltf-binary" });
      handleFile(demoFile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load demo model.");
      setStatusMessage("");
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleFile = (file?: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".glb")) {
      setError("Please select a valid .glb file.");
      return;
    }
    if (localUrl) URL.revokeObjectURL(localUrl);
    setSelectedFile(file);
    setLocalUrl(URL.createObjectURL(file));
    setResult(null);
    setComponents([]);
    setActiveView("original");
    setLoadTimes({ original: null, optimised: null });
    setError("");
    setStatusMessage(`Loaded "${file.name}" (${formatBytes(file.size)}) in Three.js.`);
  };

  const handleProcess = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError("");
    setStatusMessage("Optimising textures & mesh via glTF-Transform (Render cold start may take ~30s)...");

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("compression", compression);
    formData.append("maxTextureSize", maxTextureSize);

    try {
      const resp = await fetch(`${ASSET_API_BASE}/api/assets/process`, {
        method: "POST",
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || `Server returned HTTP ${resp.status}`);
      }
      setResult(data);
      setActiveView("optimised");
      setStatusMessage(`Done! Reduced by ${data.reduction_pct}% (${data.storage}).`);

      const compForm = new FormData();
      compForm.append("file", selectedFile);
      const compResp = await fetch(`${ASSET_API_BASE}/api/assets/components`, {
        method: "POST",
        body: compForm,
      });
      if (compResp.ok) {
        const compData = await compResp.json();
        setComponents(compData.components || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process model.");
      setStatusMessage("");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadMeasured = useCallback(
    (elapsedMs: number) => {
      setLoadTimes((prev) => ({ ...prev, [activeView]: elapsedMs }));
    },
    [activeView]
  );

  const viewerUrl =
    activeView === "optimised" && result?.optimized?.url
      ? result.optimized.url
      : localUrl || result?.original?.url || "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <section className="card">
        <div className="page-eyebrow">Classical 3D Pipeline &amp; Supabase Storage</div>
        <h1 className="page-title">3D Asset Optimizer &amp; Viewer</h1>
        <p className="page-lead">
          Upload a <code>.glb</code> model (up to 50 MB) to inspect meshes and textures, compress with
          WebP + Meshopt or Draco, host on Supabase Storage, and preview side-by-side in Three.js.
        </p>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(290px, 360px) minmax(0, 1fr)",
          gap: "1.25rem",
          alignItems: "start",
        }}
      >
        <section className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <h2 style={{ margin: 0, fontSize: "1.08rem" }}>1. Upload &amp; Compress</h2>

          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFile(e.dataTransfer.files?.[0]);
            }}
            style={{
              border: "2px dashed var(--cyan-deep)",
              borderRadius: "10px",
              padding: "1.25rem",
              textAlign: "center",
              cursor: "pointer",
              background: "rgba(5, 91, 92, 0.25)",
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".glb"
              hidden
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <span className="btn btn-cyan" style={{ marginBottom: "0.6rem" }}>
              Choose .glb File
            </span>
            <div style={{ fontSize: "0.86rem", color: "var(--text-secondary)" }}>
              {selectedFile ? `${selectedFile.name} (${formatBytes(selectedFile.size)})` : "or drag and drop here"}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleLoadDemo}
            disabled={isProcessing || loadingDemo}
          >
            {loadingDemo ? "Loading AntiqueCamera.glb..." : "Load Demo Model (AntiqueCamera.glb)"}
          </button>

          <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.86rem" }}>
            <span>Geometry Compression</span>
            <select
              value={compression}
              onChange={(e) => setCompression(e.target.value as "meshopt" | "draco")}
              disabled={isProcessing}
              style={{
                padding: "0.55rem",
                borderRadius: "8px",
                background: "var(--bg-canvas)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <option value="meshopt">Meshopt (default, fast decode)</option>
              <option value="draco">Draco (smaller geometry)</option>
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.86rem" }}>
            <span>Max WebP Texture Size</span>
            <select
              value={maxTextureSize}
              onChange={(e) => setMaxTextureSize(e.target.value)}
              disabled={isProcessing}
              style={{
                padding: "0.55rem",
                borderRadius: "8px",
                background: "var(--bg-canvas)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <option value="2048">2048 px (default)</option>
              <option value="1024">1024 px</option>
              <option value="512">512 px</option>
            </select>
          </label>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleProcess}
            disabled={!selectedFile || isProcessing}
          >
            {isProcessing ? "Processing & Uploading..." : "Inspect & Optimise Model"}
          </button>

          {statusMessage && <div style={{ color: "var(--cyan)", fontSize: "0.88rem" }}>{statusMessage}</div>}
          {error && <div style={{ color: "var(--rose)", fontSize: "0.88rem" }}>{error}</div>}
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <section className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <h2 style={{ margin: 0, fontSize: "1.08rem" }}>2. Three.js Viewer</h2>
              {selectedFile && (
                <span style={{ fontSize: "0.8rem", color: "var(--violet-soft)" }}>
                  {activeView === "optimised" && result ? "Optimised" : "Original"}: {selectedFile.name}
                </span>
              )}
            </div>
            {viewerUrl ? (
              <ViewerCanvas key={viewerUrl} modelUrl={viewerUrl} onLoadMeasured={handleLoadMeasured} />
            ) : (
              <div
                style={{
                  height: 390,
                  display: "grid",
                  placeItems: "center",
                  border: "1px dashed var(--border-subtle)",
                  borderRadius: "10px",
                  color: "var(--text-muted)",
                  padding: "1rem",
                  textAlign: "center",
                }}
              >
                Upload a .glb file on the left to inspect it interactively in Three.js.
              </div>
            )}
          </section>

          {result && (
            <section className="card" style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: 0, fontSize: "1.08rem" }}>3. Original vs. Optimised</h2>
                <span style={{ color: "var(--cyan)", fontWeight: 700 }}>
                  {result.reduction_pct >= 0 ? `-${result.reduction_pct}%` : `+${Math.abs(result.reduction_pct)}%`}
                </span>
              </div>

              <div style={{ display: "flex", gap: "0.6rem" }}>
                <button
                  type="button"
                  className={activeView === "original" ? "btn btn-primary" : "btn btn-ghost"}
                  onClick={() => setActiveView("original")}
                >
                  View Original
                </button>
                <button
                  type="button"
                  className={activeView === "optimised" ? "btn btn-cyan" : "btn btn-ghost"}
                  onClick={() => setActiveView("optimised")}
                >
                  View Optimised
                </button>
              </div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-subtle)", textAlign: "left", color: "var(--text-muted)" }}>
                    <th style={{ padding: "0.5rem" }}>Metric</th>
                    <th style={{ padding: "0.5rem" }}>Original</th>
                    <th style={{ padding: "0.5rem" }}>Optimised</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <td style={{ padding: "0.5rem" }}>File size</td>
                    <td style={{ padding: "0.5rem" }}>{formatBytes(result.original.bytes)}</td>
                    <td style={{ padding: "0.5rem", fontWeight: 700 }}>{formatBytes(result.optimized.bytes)}</td>
                  </tr>
                  <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <td style={{ padding: "0.5rem" }}>Triangles</td>
                    <td style={{ padding: "0.5rem" }}>{result.original.triangles.toLocaleString()}</td>
                    <td style={{ padding: "0.5rem" }}>{result.optimized.triangles.toLocaleString()}</td>
                  </tr>
                  <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <td style={{ padding: "0.5rem" }}>Vertices</td>
                    <td style={{ padding: "0.5rem" }}>{result.original.vertices.toLocaleString()}</td>
                    <td style={{ padding: "0.5rem" }}>{result.optimized.vertices.toLocaleString()}</td>
                  </tr>
                  <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <td style={{ padding: "0.5rem" }}>Textures</td>
                    <td style={{ padding: "0.5rem" }}>{result.original.textures}</td>
                    <td style={{ padding: "0.5rem" }}>{result.optimized.textures}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "0.5rem" }}>Viewer load time</td>
                    <td style={{ padding: "0.5rem" }}>{loadTimes.original != null ? `${loadTimes.original} ms` : "—"}</td>
                    <td style={{ padding: "0.5rem" }}>{loadTimes.optimised != null ? `${loadTimes.optimised} ms` : "—"}</td>
                  </tr>
                </tbody>
              </table>

              <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                Processing: <strong>{result.processing_ms} ms</strong> &bull; Codec:{" "}
                <strong>{result.compression}</strong> &bull; Storage: <strong>{result.storage}</strong>
                {result.optimized.url && (
                  <div style={{ marginTop: "0.4rem", wordBreak: "break-all" }}>
                    Cloud URL:{" "}
                    <a href={result.optimized.url} target="_blank" rel="noreferrer" style={{ color: "var(--cyan)" }}>
                      {result.optimized.url}
                    </a>
                  </div>
                )}
              </div>

              {components.length > 0 && (
                <div style={{ marginTop: "0.5rem", fontSize: "0.85rem" }}>
                  <div style={{ fontWeight: 600, marginBottom: "0.35rem", color: "var(--violet-soft)" }}>
                    Per-Mesh Detail Byte Costs (Measured)
                  </div>
                  {components.map((c) => (
                    <div key={c.index} style={{ color: "var(--text-secondary)" }}>
                      {c.name} ({c.triangles.toLocaleString()} tris):{" "}
                      <strong>{formatBytes(c.high_detail_bytes)}</strong> high &rarr;{" "}
                      <strong>{formatBytes(c.low_detail_bytes)}</strong> low
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default OptimizerPage;
