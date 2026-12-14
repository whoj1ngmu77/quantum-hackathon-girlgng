# TwinLite Backend

Classical 3D asset service for the TwinLite prototype. It inspects uploaded `.glb` models, compresses textures to WebP and geometry with Meshopt or Draco, stores both versions in Supabase Storage (falling back to `./storage/` if unconfigured), and measures per-mesh byte costs for the QAOA resource-allocation lab.

## Setup

```bash
cd backend
npm install
cp .env.example .env
npm start
```

Run tests and benchmarks:

```bash
npm test
node scripts/measure.mjs sample-assets/AntiqueCamera.glb
```

## Env Vars

- `PORT` (default `3001`)
- `FRONTEND_ORIGIN` (default `http://localhost:5173`; `localhost` and `127.0.0.1` are always allowed)
- `SUPABASE_URL` (base project URL, e.g. `https://<ref>.supabase.co`)
- `SUPABASE_SERVICE_ROLE_KEY` (server-side secret/service-role key)
- `SUPABASE_BUCKET` (public bucket name, e.g. `twinlite-assets`)

In Supabase: create a **Public** bucket matching `SUPABASE_BUCKET` (50 MB limit). If Supabase vars are missing or an upload fails, files are saved in `./storage/{id}/`, served at `/files/{id}/...`, and `"storage"` becomes `"local"` with a warning.

## Frontend Note (Three.js)

Default compression is `meshopt` (`EXT_meshopt_compression`) with WebP textures capped at `2048` px:

- `meshopt` output requires `MeshoptDecoder` (`loader.setMeshoptDecoder(MeshoptDecoder)`).
- `draco` output (or Draco-compressed uploads) requires `DRACOLoader` with a decoder path (`dracoLoader.setDecoderPath('/draco/'); loader.setDRACOLoader(dracoLoader)`).

## API & `curl`

```bash
# Health
curl http://localhost:3001/api/health

# Inspect
curl -F "file=@sample-assets/BoxTextured.glb" http://localhost:3001/api/assets/inspect

# Inspect + compress + store
curl -F "file=@sample-assets/AntiqueCamera.glb" \
  -F "compression=meshopt" \
  -F "maxTextureSize=2048" \
  http://localhost:3001/api/assets/process

# Saved metadata
curl http://localhost:3001/api/assets/<id>

# Per-mesh high/low byte costs
curl -F "file=@sample-assets/AntiqueCamera.glb" http://localhost:3001/api/assets/components
```

`/api/assets/process` response:
```json
{
  "id": "0c2cad55-508e-48a2-84d3-4c368eff60a7",
  "original":  { "url": "...", "bytes": 17540348, "triangles": 20066, "vertices": 21178, "textures": 6 },
  "optimized": { "url": "...", "bytes": 2201632,  "triangles": 20066, "vertices": 21178, "textures": 6 },
  "reduction_pct": 87.4,
  "processing_ms": 8312,
  "compression": "meshopt",
  "storage": "supabase",
  "warnings": []
}
```

## Limitations & Deployment

- Accepts `.glb` only (`50 MB` max; bad/empty files return `400`, oversized files return `413`).
- Missing or KTX2/Basis textures are skipped with a warning rather than crashing.
- Tiny or already-compressed models can produce small or negative `reduction_pct` (reported as measured).
- Render free tier: uses `process.env.PORT`, `sharp` Linux prebuilds work out of the box, expect ~30-50s cold starts, a 512 MB RAM cap on large uploads, and ephemeral local disk if Supabase is not configured.
