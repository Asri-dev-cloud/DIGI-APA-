import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/authRoutes.js';
import storeRoutes from './routes/storeRoutes.js';
import walletRoutes from './routes/walletRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import debtRoutes from './routes/debtRoutes.js';
import planningRoutes from './routes/planningRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import contactRoutes from './routes/contactRoutes.js';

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

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'KasUs Finance API (Phase 2)',
    timestamp: new Date().toISOString(),
  });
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
