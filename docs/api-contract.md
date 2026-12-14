# TwinLite 3D Pipeline API Contract (Backend ↔ Frontend / Quantum / QA)

**Service:** `backend/` (Node.js 18+ / Express ESM)  
**Branch:** `feat/asset-cloud-pipeline`  
**Local Base URL:** `http://localhost:3001`  
**CORS Allowed Origins:** `FRONTEND_ORIGIN` (default `http://localhost:5173`) + any `localhost` / `127.0.0.1` port  

---

## 1. Three.js Viewer Loader Requirements (Important for Member 1)

- **Default compression:** `meshopt` (`EXT_meshopt_compression`)
- **Optional compression:** `draco` (`KHR_draco_mesh_compression`)
- **Textures:** Converted to **WebP** (`EXT_texture_webp` / `image/webp`) and resized to `maxTextureSize` (default `2048`).
- **Required Three.js `GLTFLoader` setup:**
  - Always attach `MeshoptDecoder` (from `three/examples/jsm/libs/meshopt_decoder.module.js`) for the default `meshopt` output:
    ```js
    import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
    import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
    import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    // Needed if compression=draco is selected (or uploaded GLBs already use Draco):
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/'); // or CDN decoder path
    loader.setDRACOLoader(dracoLoader);
    ```

---

## 2. Endpoints

### `GET /api/health`
Response `200 OK`:
```json
{ "ok": true }
```

### `POST /api/assets/inspect`
- **Content-Type:** `multipart/form-data`
- **Field:** `file` (`.glb`, max 50 MB)
- **Response `200 OK`:**
  ```json
  {
    "bytes": 17540348,
    "meshes": 2,
    "primitives": 2,
    "triangles": 20066,
    "vertices": 21178,
    "materials": 2,
    "textures": 6,
    "textureDetails": [
      {
        "name": "camera_camera_Normal",
        "mimeType": "image/png",
        "width": 2048,
        "height": 2048,
        "bytes": 4826705
      }
    ],
    "compression": { "draco": false, "meshopt": false },
    "extensionsUsed": [],
    "unsupportedPrimitiveModes": [],
    "warnings": []
  }
  ```

### `POST /api/assets/process`
- **Content-Type:** `multipart/form-data`
- **Fields:**
  - `file` (required): `.glb` file, max 50 MB
  - `compression` (optional): `"meshopt"` (default) or `"draco"`
  - `maxTextureSize` (optional): positive integer max texture dimension in px (default `2048`)
- **Response `200 OK` Schema:**
  ```json
  {
    "id": "a1b2c3d4-...",
    "original":  { "url": "", "bytes": 0, "triangles": 0, "vertices": 0, "textures": 0 },
    "optimized": { "url": "", "bytes": 0, "triangles": 0, "vertices": 0, "textures": 0 },
    "reduction_pct": 0,
    "processing_ms": 0,
    "compression": "meshopt",
    "storage": "supabase",
    "warnings": []
  }
  ```
  - `reduction_pct`: `(original.bytes - optimized.bytes) / original.bytes * 100` rounded to 1 decimal place (may be small or negative on tiny/already-compressed files).
  - `storage`: `"supabase"` when Supabase Storage succeeds, or `"local"` (with a warning in `warnings`) when running in local fallback mode.

### `GET /api/assets/:id`
- Returns the stored `meta.json` object (same schema as `POST /api/assets/process`) for a past run, or `404` `{ "error": "..." }`.

### `POST /api/assets/components` (Quantum Lab Real Byte Costs)
- **Content-Type:** `multipart/form-data`
- **Fields:** `file` (required `.glb`), `lowTextureSize` (optional integer, default `512`), `simplifyRatio` (optional `(0, 1]`, default `0.5`)
- **Response `200 OK`:** Returns `total_bytes`, `component_count`, `processing_ms`, `warnings`, and `components[]` ordered by mesh index (`0..N-1`) with real measured `name`, `triangles`, `geometry_bytes`, `texture_bytes`, `high_detail_bytes`, `low_triangles`, `low_geometry_bytes`, `low_texture_bytes`, and `low_detail_bytes`.

### Error Responses (`4xx` / `5xx`)
All errors return JSON:
```json
{ "error": "Human-readable error message" }
```
- `400`: Missing/empty file, non-`.glb` file, invalid GLB header, invalid `compression` or `maxTextureSize`.
- `413`: Upload exceeds 50 MB limit.
- `404`: Unknown asset ID on `GET /api/assets/:id`.

---

## 3. Sample Mock Response (For Member 1 UI Prototyping Only)

> Do **not** treat these numbers as measured metrics — this is strictly a static mock shape so the frontend can build upload + before/after cards in parallel before Milestone 4 goes live.

```json
{
  "id": "mock-demo-001",
  "original": {
    "url": "http://localhost:3001/files/mock-demo-001/original.glb",
    "bytes": 17540348,
    "triangles": 20066,
    "vertices": 21178,
    "textures": 6
  },
  "optimized": {
    "url": "http://localhost:3001/files/mock-demo-001/optimized.glb",
    "bytes": 1850000,
    "triangles": 20066,
    "vertices": 21178,
    "textures": 6
  },
  "reduction_pct": 89.5,
  "processing_ms": 1420,
  "compression": "meshopt",
  "storage": "local",
  "warnings": ["MOCK RESPONSE FOR FRONTEND PROTOTYPING"]
}
```

