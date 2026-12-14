import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { inspect, isValidGlbBuffer } from '../model_pipeline.mjs';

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

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true });
});

router.post('/assets/inspect', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      res.status(400).json({ error: 'Uploaded file is missing or empty' });
      return;
    }

    if (!isValidGlbBuffer(req.file.buffer)) {
      res.status(400).json({ error: 'Invalid GLB file: missing glTF binary header' });
      return;
    }

    const report = await inspect(req.file.buffer);
    res.json(report);
  } catch (err) {
    if (!err.status) {
      err.status = 400;
    }
    next(err);
  }
});

export default router;
