import { useRef, useState } from "react";

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function UploadPanel({
  selectedFile,
  onFileSelect,
  compression,
  onCompressionChange,
  textureFormat,
  onTextureFormatChange,
  onProcess,
  isProcessing,
  statusMessage,
  error,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files) => {
    const file = files?.[0];
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".glb") && !lower.endsWith(".gltf")) {
      onFileSelect(null, "Please select a valid .glb or .gltf file.");
      return;
    }
    onFileSelect(file, null);
  };

  return (
    <section className="card">
      <h2>1. Upload &amp; Optimise 3D Asset</h2>
      <p className="muted">
        Select an industrial GLB/GLTF model to inspect geometry, compress it, and upload it to cloud storage.
      </p>

      <div
        className={`dropzone ${isDragging ? "dropzone-active" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".glb,.gltf"
          hidden
          onChange={(e) => handleFiles(e.target.files)}
        />
        {selectedFile ? (
          <div>
            <strong>{selectedFile.name}</strong>
            <div className="muted">Original size: {formatBytes(selectedFile.size)}</div>
          </div>
        ) : (
          <div>
            <strong>Click to choose a .glb / .gltf file</strong>
            <div className="muted">or drag and drop it here</div>
          </div>
        )}
      </div>

      <div className="controls-grid">
        <label className="field">
          <span>Mesh Compression</span>
          <select
            value={compression}
            onChange={(e) => onCompressionChange(e.target.value)}
            disabled={isProcessing}
          >
            <option value="meshopt">Meshopt (fast decode)</option>
            <option value="draco">Draco (smaller geometry)</option>
            <option value="quantize">Quantize only</option>
          </select>
        </label>

        <label className="field">
          <span>Texture Format</span>
          <select
            value={textureFormat}
            onChange={(e) => onTextureFormatChange(e.target.value)}
            disabled={isProcessing}
          >
            <option value="webp">WebP</option>
            <option value="auto">Auto / Keep</option>
          </select>
        </label>
      </div>

      <button
        className="primary-btn"
        onClick={onProcess}
        disabled={!selectedFile || isProcessing}
      >
        {isProcessing ? "Processing & Uploading..." : "Inspect & Optimise Model"}
      </button>

      {statusMessage && <p className="status-ok">{statusMessage}</p>}
      {error && <p className="status-err">{error}</p>}
    </section>
  );
}
