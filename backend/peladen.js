import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import apiRoutes from './routes/apiRoutes.js';
import { checkHealth } from './config/basisData.js';
import { ensureSeeded } from './utils/seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
if (!process.env.VERCEL) {
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
}

app.get('/api/health', async (_req, res) => {
  try {
    const db = await checkHealth();
    return res.json({
      success: true,
      service: 'Sistem Manajemen Bumi Hade API',
      database: db.engine,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Health check DB error:', error);
    return res.status(500).json({
      success: false,
      service: 'Sistem Manajemen Bumi Hade API',
      database: 'error',
      timestamp: new Date().toISOString(),
    });
  }
});

let seedPromise = null;
function ensureSeededOnce() {
  if (!seedPromise) {
    seedPromise = ensureSeeded().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

app.use('/api', async (_req, _res, next) => {
  try {
    await ensureSeededOnce();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api', apiRoutes);

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  return res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan internal pada server.',
  });
});

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
});

if (!process.env.VERCEL) {
  ensureSeeded()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`✅ Sistem Manajemen Bumi Hade backend berjalan di http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('❌ Gagal inisialisasi data awal:', err);
      process.exit(1);
    });
}

export default app;
