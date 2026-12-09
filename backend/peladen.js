import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/ruteAutentikasi.js';
import storeRoutes from './routes/ruteToko.js';
import walletRoutes from './routes/ruteDompet.js';
import categoryRoutes from './routes/ruteKategori.js';
import transactionRoutes from './routes/ruteTransaksi.js';
import debtRoutes from './routes/ruteKasbon.js';
import planningRoutes from './routes/rutePerencanaan.js';
import reportRoutes from './routes/ruteLaporan.js';
import teamRoutes from './routes/ruteTim.js';
import contactRoutes from './routes/ruteKontak.js';
import personalRoutes from './routes/rutePribadi.js';
import pool from './config/basisData.js';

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
app.use(express.json());
if (!process.env.VERCEL) {
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({
      success: true,
      service: 'KasUs Finance API (Phase 2)',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Health check DB error:', error);
    return res.status(500).json({
      success: false,
      service: 'KasUs Finance API (Phase 2)',
      database: 'error',
      timestamp: new Date().toISOString(),
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/wallets', walletRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/debts', debtRoutes);
app.use('/api/planning', planningRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/personal', personalRoutes);

app.use((err, _req, res, _next) => {
  if (err?.message?.includes('gambar') || err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 5 MB.' : err.message,
    });
  }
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
  app.listen(PORT, () => {
    console.log(`KasUs Finance backend berjalan di http://localhost:${PORT}`);
  });
}

export default app;
