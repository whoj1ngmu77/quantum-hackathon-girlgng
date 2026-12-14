import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import assetsRouter from './routes/assets.mjs';
import { STORAGE_DIR, getStorageMode } from './storage.mjs';

const __filename = fileURLToPath(import.meta.url);

export { getStorageMode };

export function createCorsOptions() {
  const configuredOrigin = process.env.FRONTEND_ORIGIN?.trim();

  return {
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      if (configuredOrigin && origin === configuredOrigin) {
        callback(null, true);
        return;
      }

      try {
        const parsed = new URL(origin);
        if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
          callback(null, true);
          return;
        }
      } catch {
        // Reject malformed Origin headers below.
      }

      callback(new Error('Origin not allowed by CORS'));
    },
  };
}

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(cors(createCorsOptions()));
  app.use(express.json());

  app.use(
    '/files',
    express.static(STORAGE_DIR, {
      setHeaders(res, filePath) {
        if (filePath.endsWith('.glb')) {
          res.setHeader('Content-Type', 'model/gltf-binary');
        }
      },
    })
  );

  app.use('/api', assetsRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      res.status(status).json({ error: err.message });
      return;
    }

    const status = err.status || (err.message === 'Origin not allowed by CORS' ? 403 : 500);
    res.status(status).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  const port = Number(process.env.PORT) || 3001;
  const storageMode = getStorageMode();
  const app = createApp();

  app.listen(port, () => {
    console.log(`TwinLite backend listening on port ${port}`);
    console.log(
      `Storage mode: ${storageMode}${storageMode === 'local' ? ' (Supabase env vars not fully configured)' : ''}`
    );
  });
}
