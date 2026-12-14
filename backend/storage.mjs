import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const STORAGE_DIR = path.join(__dirname, 'storage');

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{4,64}$/;

export function isValidAssetId(id) {
  return typeof id === 'string' && SAFE_ID_RE.test(id);
}

export function getSupabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim() || '';
  let url = rawUrl.replace(/\/+$/, '');
  if (url) {
    try {
      url = new URL(url).origin;
    } catch {
      // Keep raw value so upload fails clearly if malformed.
    }
  }
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  const bucket = process.env.SUPABASE_BUCKET?.trim() || '';
  return {
    configured: Boolean(url && serviceRoleKey && bucket),
    url,
    serviceRoleKey,
    bucket,
  };
}

export function getStorageMode() {
  return getSupabaseConfig().configured ? 'supabase' : 'local';
}

function createSupabaseClient(cfg) {
  return createClient(cfg.url, cfg.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function buildLocalUrl(baseUrl, id, filename) {
  const prefix = baseUrl ? baseUrl.replace(/\/+$/, '') : '';
  return `${prefix}/files/${id}/${filename}`;
}

async function writeLocalRun({ id, originalBuffer, optimizedBuffer, meta }) {
  const runDir = path.join(STORAGE_DIR, id);
  await fs.mkdir(runDir, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(runDir, 'original.glb'), originalBuffer),
    fs.writeFile(path.join(runDir, 'optimized.glb'), optimizedBuffer),
    fs.writeFile(path.join(runDir, 'meta.json'), JSON.stringify(meta, null, 2)),
  ]);
}

async function uploadSupabaseRun({
  cfg,
  id,
  originalBuffer,
  optimizedBuffer,
  buildMeta,
}) {
  const client = createSupabaseClient(cfg);
  const bucket = client.storage.from(cfg.bucket);

  const origPath = `${id}/original.glb`;
  const optPath = `${id}/optimized.glb`;
  const metaPath = `${id}/meta.json`;

  const [origUpload, optUpload] = await Promise.all([
    bucket.upload(origPath, originalBuffer, {
      contentType: 'model/gltf-binary',
      upsert: true,
    }),
    bucket.upload(optPath, optimizedBuffer, {
      contentType: 'model/gltf-binary',
      upsert: true,
    }),
  ]);

  if (origUpload.error) {
    throw new Error(origUpload.error.message || 'Failed to upload original.glb');
  }
  if (optUpload.error) {
    throw new Error(optUpload.error.message || 'Failed to upload optimized.glb');
  }

  const origUrl = bucket.getPublicUrl(origPath)?.data?.publicUrl;
  const optUrl = bucket.getPublicUrl(optPath)?.data?.publicUrl;
  if (!origUrl || !optUrl) {
    throw new Error('Supabase did not return public URLs');
  }

  const meta = buildMeta({
    originalUrl: origUrl,
    optimizedUrl: optUrl,
    storage: 'supabase',
    storageWarning: null,
  });

  const metaUpload = await bucket.upload(
    metaPath,
    Buffer.from(JSON.stringify(meta, null, 2), 'utf8'),
    {
      contentType: 'application/json',
      upsert: true,
    }
  );
  if (metaUpload.error) {
    throw new Error(metaUpload.error.message || 'Failed to upload meta.json');
  }

  return meta;
}

/**
 * Stores original.glb, optimized.glb, and meta.json in Supabase Storage,
 * falling back to local ./storage/{id}/ if Supabase is unconfigured or fails.
 */
export async function storeAssetRun({
  id,
  originalBuffer,
  optimizedBuffer,
  baseUrl,
  buildMeta,
}) {
  if (!isValidAssetId(id)) {
    throw new Error('Invalid asset ID');
  }

  const cfg = getSupabaseConfig();
  let fallbackWarning = null;

  if (cfg.configured) {
    try {
      return await uploadSupabaseRun({
        cfg,
        id,
        originalBuffer,
        optimizedBuffer,
        buildMeta,
      });
    } catch (err) {
      fallbackWarning = `Supabase Storage upload failed (${err.message}); stored locally instead.`;
      console.warn(fallbackWarning);
    }
  } else {
    fallbackWarning =
      'Supabase Storage is not configured; stored locally under /files/.';
  }

  const meta = buildMeta({
    originalUrl: buildLocalUrl(baseUrl, id, 'original.glb'),
    optimizedUrl: buildLocalUrl(baseUrl, id, 'optimized.glb'),
    storage: 'local',
    storageWarning: fallbackWarning,
  });

  await writeLocalRun({ id, originalBuffer, optimizedBuffer, meta });
  return meta;
}

/**
 * Retrieves stored metadata for a past run from Supabase (if configured) or local storage.
 */
export async function getAssetMeta(id) {
  if (!isValidAssetId(id)) {
    return null;
  }

  const cfg = getSupabaseConfig();
  if (cfg.configured) {
    try {
      const client = createSupabaseClient(cfg);
      const { data, error } = await client.storage
        .from(cfg.bucket)
        .download(`${id}/meta.json`);
      if (!error && data) {
        return JSON.parse(await data.text());
      }
    } catch {
      // Fall through to local metadata lookup.
    }
  }

  try {
    const raw = await fs.readFile(path.join(STORAGE_DIR, id, 'meta.json'), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

