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
  maxTextureSize,
  onMaxTextureSizeChange,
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
    if (!lower.endsWith(".glb")) {
      onFileSelect(null, "Please select a valid .glb file.");
      return;
    }
    onFileSelect(file, null);
  };

  return (
    <section className="card">
      <h2>1. Upload &amp; Optimise 3D Asset</h2>
      <p className="muted">
        Select a .glb model (up to 50 MB) to inspect geometry, compress textures/meshes, and store it in Supabase.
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
          accept=".glb"
          hidden
          onChange={(e) => handleFiles(e.target.files)}
        />
        <span className="browse-pill">Choose .glb File</span>
        {selectedFile ? (
          <div>
            <strong>{selectedFile.name}</strong>
            <div className="muted">Original size: {formatBytes(selectedFile.size)}</div>
          </div>
        ) : (
          <div className="muted">or drag and drop a .glb file here</div>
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
            <option value="meshopt">Meshopt (default, fast decode)</option>
            <option value="draco">Draco (smaller geometry)</option>
          </select>
        </label>

        <label className="field">
          <span>Max WebP Texture Size</span>
          <select
            value={maxTextureSize}
            onChange={(e) => onMaxTextureSizeChange(e.target.value)}
            disabled={isProcessing}
          >
            <option value="2048">2048 px (default)</option>
            <option value="1024">1024 px</option>
            <option value="512">512 px</option>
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
