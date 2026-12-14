import { useEffect, useState } from "react";
import UploadPanel from "./components/UploadPanel";
import "./App.css";

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [localUrl, setLocalUrl] = useState("");
  const [compression, setCompression] = useState("meshopt");
  const [textureFormat, setTextureFormat] = useState("webp");
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");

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
    setError("");
    setStatusMessage(file ? `Loaded "${file.name}" locally. Ready to process.` : "");
  };

  const handleProcess = () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError("");
    setStatusMessage(
      `Prepared "${selectedFile.name}" (${compression}, ${textureFormat}). Backend connection will be wired in Step 4.`
    );
    setIsProcessing(false);
  };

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
        </div>

        <div className="right-col">
          <section className="card viewer-placeholder">
            <h2>2. 3D Model Viewer</h2>
            <p className="muted">
              {localUrl
                ? `Model ready for Three.js preview: ${selectedFile?.name}`
                : "Upload a .glb/.gltf file to preview it here (Three.js viewer coming in Step 3)."}
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
