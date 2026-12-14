import crypto from 'node:crypto';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import {
  inspect,
  isValidGlbBuffer,
  measureComponents,
  optimise,
} from '../model_pipeline.mjs';
import { getAssetMeta, isValidAssetId, storeAssetRun } from '../storage.mjs';

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext !== '.glb') {
      const err = new Error('Only .glb files are supported');
      err.status = 400;
      cb(err);
      return;
    }
    cb(null, true);
  },
});

function validateUploadedGlb(req) {
  if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
    const err = new Error('Uploaded file is missing or empty');
    err.status = 400;
    throw err;
  }

  if (!isValidGlbBuffer(req.file.buffer)) {
    const err = new Error('Invalid GLB file: missing glTF binary header');
    err.status = 400;
    throw err;
  }
}

function parseProcessOptions(body = {}) {
  let compression = 'meshopt';
  if (body.compression !== undefined && body.compression !== '') {
    if (body.compression !== 'meshopt' && body.compression !== 'draco') {
      const err = new Error("Invalid compression option. Expected 'meshopt' or 'draco'");
      err.status = 400;
      throw err;
    }
    compression = body.compression;
  }

  let maxTextureSize = 2048;
  if (body.maxTextureSize !== undefined && body.maxTextureSize !== '') {
    const parsed = Number(body.maxTextureSize);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      const err = new Error('Invalid maxTextureSize. Expected a positive integer');
      err.status = 400;
      throw err;
    }
    maxTextureSize = parsed;
  }

  return { compression, maxTextureSize };
}

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true });
});

router.post('/assets/inspect', upload.single('file'), async (req, res, next) => {
  try {
    validateUploadedGlb(req);
    const report = await inspect(req.file.buffer);
    res.json(report);
  } catch (err) {
    if (!err.status) {
      err.status = 400;
    }
    next(err);
  }
});

router.post('/assets/process', upload.single('file'), async (req, res, next) => {
  try {
    validateUploadedGlb(req);
    const { compression, maxTextureSize } = parseProcessOptions(req.body);

    const originalBuffer = req.file.buffer;
    const originalReport = await inspect(originalBuffer);
    const optResult = await optimise(originalBuffer, {
      compression,
      maxTextureSize,
    });

    const reduction_pct =
      originalReport.bytes > 0
        ? Math.round(
            ((originalReport.bytes - optResult.inspect.bytes) / originalReport.bytes) * 1000
          ) / 10
        : 0;

    const id = crypto.randomUUID();
    const host = req.get('host');
    const baseUrl = host ? `${req.protocol}://${host}` : '';

    const meta = await storeAssetRun({
      id,
      originalBuffer,
      optimizedBuffer: optResult.buffer,
      baseUrl,
      buildMeta({ originalUrl, optimizedUrl, storage, storageWarning }) {
        const warnings = [
          ...new Set([
            ...originalReport.warnings,
            ...optResult.warnings,
            ...(storageWarning ? [storageWarning] : []),
          ]),
        ];

        return {
          id,
          original: {
            url: originalUrl,
            bytes: originalReport.bytes,
            triangles: originalReport.triangles,
            vertices: originalReport.vertices,
            textures: originalReport.textures,
          },
          optimized: {
            url: optimizedUrl,
            bytes: optResult.inspect.bytes,
            triangles: optResult.inspect.triangles,
            vertices: optResult.inspect.vertices,
            textures: optResult.inspect.textures,
          },
          reduction_pct,
          processing_ms: optResult.processing_ms,
          compression,
          storage,
          warnings,
        };
      },
    });

    res.json(meta);
  } catch (err) {
    if (!err.status) {
      err.status = 400;
    }
    next(err);
  }
});

router.post('/assets/components', upload.single('file'), async (req, res, next) => {
  try {
    validateUploadedGlb(req);

    const lowTextureSize =
      req.body?.lowTextureSize !== undefined && req.body.lowTextureSize !== ''
        ? Number(req.body.lowTextureSize)
        : 512;
    if (!Number.isInteger(lowTextureSize) || lowTextureSize <= 0) {
      res.status(400).json({ error: 'Invalid lowTextureSize. Expected a positive integer' });
      return;
    }

    const simplifyRatio =
      req.body?.simplifyRatio !== undefined && req.body.simplifyRatio !== ''
        ? Number(req.body.simplifyRatio)
        : 0.5;
    if (!Number.isFinite(simplifyRatio) || simplifyRatio <= 0 || simplifyRatio > 1) {
      res.status(400).json({ error: 'Invalid simplifyRatio. Expected a number in (0, 1]' });
      return;
    }

    const report = await measureComponents(req.file.buffer, {
      lowTextureSize,
      simplifyRatio,
    });
    res.json(report);
  } catch (err) {
    if (!err.status) {
      err.status = 400;
    }
    next(err);
  }
});

router.get('/assets/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidAssetId(id)) {
      res.status(400).json({ error: 'Invalid asset ID' });
      return;
    }

    const meta = await getAssetMeta(id);
    if (!meta) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }

    res.json(meta);
  } catch (err) {
    next(err);
  }
});

export default router;
