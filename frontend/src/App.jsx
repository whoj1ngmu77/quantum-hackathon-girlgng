import { useCallback, useEffect, useState } from "react";
import UploadPanel from "./components/UploadPanel";
import ModelViewer from "./components/ModelViewer";
import ResultsPanel from "./components/ResultsPanel";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [localUrl, setLocalUrl] = useState("");
  const [compression, setCompression] = useState("meshopt");
  const [maxTextureSize, setMaxTextureSize] = useState(2048);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [backendOffline, setBackendOffline] = useState(false);

  const [result, setResult] = useState(null);
  const [activeView, setActiveView] = useState("original");
  const [loadTimes, setLoadTimes] = useState({ original: null, optimised: null });

  useEffect(() => {
    return () => {
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [localUrl]);

  const handleFileSelect = (file, validationError) => {
    if (validationError) {
      setError(validationError);
      return;
    }
    if (localUrl) URL.revokeObjectURL(localUrl);
    setSelectedFile(file);
    setLocalUrl(file ? URL.createObjectURL(file) : "");
    setResult(null);
    setActiveView("original");
    setLoadTimes({ original: null, optimised: null });
    setBackendOffline(false);
    setError("");
    setStatusMessage(file ? `Loaded "${file.name}" in Three.js viewer.` : "");
  };

  const handleProcess = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError("");
    setBackendOffline(false);
    setStatusMessage("Uploading and running glTF-Transform pipeline...");

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("compression", compression);
    formData.append("maxTextureSize", String(maxTextureSize || 2048));

    try {
      const resp = await fetch(`${API_BASE}/api/assets/process`, {
        method: "POST",
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || `Server returned HTTP ${resp.status}`);
      }
      setResult(data);
      setActiveView("optimised");
      setStatusMessage(
        `Done! Reduced by ${data.reduction_pct}% (${data.storage}).`
      );
    } catch (err) {
      const msg = err?.message || "Failed to process model.";
      const isNetworkErr = msg.includes("Failed to fetch") || msg.includes("NetworkError");
      setBackendOffline(isNetworkErr);
      setError(
        isNetworkErr
          ? `Cannot reach backend at ${API_BASE}. Start Member 2 backend on port 3001, or use the offline UI preview below.`
          : msg
      );
      setStatusMessage("");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMockPreview = () => {
    if (!selectedFile) return;
    const estOptimised = Math.round(selectedFile.size * 0.42);
    setResult({
      id: "mock-demo-001",
      isDemoMock: true,
      original: {
        url: localUrl,
        bytes: selectedFile.size,
        triangles: 15452,
        vertices: 14556,
        textures: 5,
      },
      optimized: {
        url: localUrl,
        bytes: estOptimised,
        triangles: 15452,
        vertices: 14556,
        textures: 5,
      },
      reduction_pct: 58.0,
      processing_ms: 420,
      compression,
      storage: "local",
      warnings: ["MOCK RESPONSE FOR FRONTEND PROTOTYPING (backend offline)"],
    });
    setActiveView("optimised");
    setError("");
    setStatusMessage("Loaded offline UI demo comparison.");
  };

  const handleLoadMeasured = useCallback(
    (elapsedMs) => {
      setLoadTimes((prev) => ({ ...prev, [activeView]: elapsedMs }));
    },
    [activeView]
  );

  const viewerUrl =
    activeView === "optimised" && result?.optimized?.url
      ? result.optimized.url
      : localUrl || result?.original?.url || "";

  const viewerLabel = selectedFile
    ? `${activeView === "optimised" && result ? "Optimised" : "Original"}: ${selectedFile.name}`
    : "";

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <span className="badge">TwinLite • Track 5</span>
          <h1>Cloud-Ready 3D Asset Optimisation</h1>
        </div>
      </header>

      <main className="main-grid">
        <div className="left-col">
          <UploadPanel
            selectedFile={selectedFile}
            onFileSelect={handleFileSelect}
            compression={compression}
            onCompressionChange={setCompression}
            maxTextureSize={maxTextureSize}
            onMaxTextureSizeChange={setMaxTextureSize}
            onProcess={handleProcess}
            isProcessing={isProcessing}
            statusMessage={statusMessage}
            error={error}
          />

          {backendOffline && (
            <button
              type="button"
              className="secondary-btn"
              onClick={handleMockPreview}
            >
              Preview Comparison UI (Offline Demo)
            </button>
          )}
        </div>

        <div className="right-col">
          <ModelViewer
            modelUrl={viewerUrl}
            label={viewerLabel}
            onLoadMeasured={handleLoadMeasured}
          />

          <ResultsPanel
            result={result}
            activeView={activeView}
            onSwitchView={setActiveView}
            loadTimes={loadTimes}
          />
        </div>
      </main>
    </div>
  );
}
