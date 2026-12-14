import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspect, optimise } from '../model_pipeline.mjs';
import { createApp } from '../server.mjs';
import { STORAGE_DIR } from '../storage.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SAMPLE_BOX = path.join(__dirname, '..', 'sample-assets', 'BoxTextured.glb');

describe('TwinLite 3D pipeline and API', () => {
  let server;
  let baseUrl;
  let boxBuffer;
  const createdIds = [];
  const savedSupabaseEnv = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_BUCKET: process.env.SUPABASE_BUCKET,
  };

  before(async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_BUCKET;

    boxBuffer = await fs.readFile(SAMPLE_BOX);
    const app = createApp();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    for (const id of createdIds) {
      await fs.rm(path.join(STORAGE_DIR, id), { recursive: true, force: true });
    }
    for (const [key, val] of Object.entries(savedSupabaseEnv)) {
      if (val === undefined) delete process.env[key];
      else process.env[key] = val;
    }
  });

  it('inspects a sample GLB accurately', async () => {
    const report = await inspect(boxBuffer);
    assert.equal(report.bytes, boxBuffer.byteLength);
    assert.equal(report.meshes, 1);
    assert.equal(report.primitives, 1);
    assert.equal(report.triangles, 12);
    assert.equal(report.vertices, 24);
    assert.equal(report.materials, 1);
    assert.equal(report.textures, 1);
    assert.equal(report.textureDetails.length, 1);
    assert.equal(report.textureDetails[0].mimeType, 'image/png');
    assert.deepEqual(
      [report.textureDetails[0].width, report.textureDetails[0].height],
      [256, 256]
    );
    assert.deepEqual(report.compression, { draco: false, meshopt: false });
  });

  it('optimises with meshopt and draco and preserves mesh count', async () => {
    const orig = await inspect(boxBuffer);

    const meshoptRes = await optimise(boxBuffer, { compression: 'meshopt' });
    assert.equal(meshoptRes.inspect.meshes, orig.meshes);
    assert.equal(meshoptRes.inspect.triangles, orig.triangles);
    assert.equal(meshoptRes.inspect.compression.meshopt, true);
    assert.equal(meshoptRes.inspect.compression.draco, false);

    const dracoRes = await optimise(boxBuffer, { compression: 'draco' });
    assert.equal(dracoRes.inspect.meshes, orig.meshes);
    assert.equal(dracoRes.inspect.triangles, orig.triangles);
    assert.equal(dracoRes.inspect.compression.draco, true);
    assert.equal(dracoRes.inspect.compression.meshopt, false);
  });

  it('processes an upload with local fallback when Supabase env vars are absent and matches schema', async () => {
    const form = new FormData();
    form.append('file', new Blob([boxBuffer], { type: 'model/gltf-binary' }), 'BoxTextured.glb');

    const res = await fetch(`${baseUrl}/api/assets/process`, {
      method: 'POST',
      headers: { Origin: 'http://localhost:5173' },
      body: form,
    });

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    const body = await res.json();
    createdIds.push(body.id);

    assert.deepEqual(
      Object.keys(body).sort(),
      [
        'compression',
        'id',
        'optimized',
        'original',
        'processing_ms',
        'reduction_pct',
        'storage',
        'warnings',
      ].sort()
    );
    assert.deepEqual(
      Object.keys(body.original).sort(),
      ['bytes', 'textures', 'triangles', 'url', 'vertices'].sort()
    );
    assert.deepEqual(
      Object.keys(body.optimized).sort(),
      ['bytes', 'textures', 'triangles', 'url', 'vertices'].sort()
    );

    assert.equal(body.compression, 'meshopt');
    assert.equal(body.storage, 'local');
    assert.ok(body.warnings.length > 0);
    assert.equal(body.original.bytes, boxBuffer.byteLength);
    assert.equal(
      body.reduction_pct,
      Math.round(((body.original.bytes - body.optimized.bytes) / body.original.bytes) * 1000) / 10
    );

    const optFileRes = await fetch(body.optimized.url, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(optFileRes.status, 200);
    const optBuf = Buffer.from(await optFileRes.arrayBuffer());
    assert.equal(optBuf.byteLength, body.optimized.bytes);

    const metaRes = await fetch(`${baseUrl}/api/assets/${body.id}`);
    assert.equal(metaRes.status, 200);
    const metaBody = await metaRes.json();
    assert.equal(metaBody.id, body.id);
  });

  it('rejects non-GLB, empty, corrupt, and oversized uploads with 4xx JSON errors', async () => {
    // Non-GLB file
    const txtForm = new FormData();
    txtForm.append('file', new Blob(['hello world'], { type: 'text/plain' }), 'notes.txt');
    const txtRes = await fetch(`${baseUrl}/api/assets/process`, { method: 'POST', body: txtForm });
    assert.equal(txtRes.status, 400);
    const txtJson = await txtRes.json();
    assert.ok(txtJson.error);

    // Empty .glb upload
    const emptyForm = new FormData();
    emptyForm.append('file', new Blob([], { type: 'model/gltf-binary' }), 'empty.glb');
    const emptyRes = await fetch(`${baseUrl}/api/assets/inspect`, { method: 'POST', body: emptyForm });
    assert.equal(emptyRes.status, 400);
    assert.ok((await emptyRes.json()).error);

    // Corrupt .glb bytes
    const badForm = new FormData();
    badForm.append('file', new Blob([Buffer.from('not-a-glb-header')], { type: 'model/gltf-binary' }), 'bad.glb');
    const badRes = await fetch(`${baseUrl}/api/assets/inspect`, { method: 'POST', body: badForm });
    assert.equal(badRes.status, 400);
    assert.ok((await badRes.json()).error);

    // Oversized upload (> 50 MB)
    const oversized = Buffer.alloc(50 * 1024 * 1024 + 1024);
    oversized.write('glTF', 0, 'ascii');
    const bigForm = new FormData();
    bigForm.append('file', new Blob([oversized], { type: 'model/gltf-binary' }), 'huge.glb');
    const bigRes = await fetch(`${baseUrl}/api/assets/process`, { method: 'POST', body: bigForm });
    assert.equal(bigRes.status, 413);
    assert.ok((await bigRes.json()).error);
  });

  it('measures per-component high and low detail byte costs', async () => {
    const form = new FormData();
    form.append('file', new Blob([boxBuffer], { type: 'model/gltf-binary' }), 'BoxTextured.glb');

    const res = await fetch(`${baseUrl}/api/assets/components`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 200);
    const body = await res.json();

    assert.equal(body.total_bytes, boxBuffer.byteLength);
    assert.equal(body.component_count, 1);
    assert.equal(body.components.length, 1);
    const comp = body.components[0];
    assert.equal(comp.index, 0);
    assert.equal(comp.triangles, 12);
    assert.ok(comp.geometry_bytes > 0);
    assert.ok(comp.texture_bytes > 0);
    assert.equal(comp.high_detail_bytes, comp.geometry_bytes + comp.texture_bytes);
    assert.equal(comp.low_detail_bytes, comp.low_geometry_bytes + comp.low_texture_bytes);
    assert.ok(comp.low_detail_bytes > 0);
  });
});

