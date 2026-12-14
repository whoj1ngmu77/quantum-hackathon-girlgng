import { useCallback, useEffect, useState } from "react";
import UploadPanel from "./components/UploadPanel";
import ModelViewer from "./components/ModelViewer";
import ResultsPanel from "./components/ResultsPanel";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [localUrl, setLocalUrl] = useState("");
  const [compression, setCompression] = useState("meshopt");
  const [textureFormat, setTextureFormat] = useState("webp");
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
    formData.append("texture_format", textureFormat);

    try {
      const resp = await fetch(`${API_BASE}/api/assets/process`, {
        method: "POST",
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.detail || `Server returned HTTP ${resp.status}`);
      }
      setResult(data);
      setActiveView("optimised");
      setStatusMessage(
        `Done! Reduced by ${data.reduction_percent}% (${data.storage_mode}).`
      );
    } catch (err) {
      const msg = err?.message || "Failed to process model.";
      const isNetworkErr = msg.includes("Failed to fetch") || msg.includes("NetworkError");
      setBackendOffline(isNetworkErr);
      setError(
        isNetworkErr
          ? `Cannot reach backend at ${API_BASE}. Start FastAPI on port 8000, or use the offline UI preview below.`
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
      isDemoMock: true,
      filename: selectedFile.name,
      original_bytes: selectedFile.size,
      optimised_bytes: estOptimised,
      reduction_percent: 58.0,
      processing_time_ms: 420,
      inspection: {
        before: { triangle_count: 15452, vertex_count: 14556, texture_count: 5 },
        after: { triangle_count: 15452, vertex_count: 14556, texture_count: 5 },
      },
      original_url: localUrl,
      optimised_url: localUrl,
      storage_mode: "demo_mock",
      limitation: "Offline preview only — start backend/main.py for real glTF-Transform output.",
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
    activeView === "optimised" && result?.optimised_url
      ? result.optimised_url
      : localUrl || result?.original_url || "";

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
            textureFormat={textureFormat}
            onTextureFormatChange={setTextureFormat}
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
