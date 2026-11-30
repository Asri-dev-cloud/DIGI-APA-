import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isServerlessOrSupabase = Boolean(
  process.env.VERCEL || (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
);

const RECEIPTS_DIR = path.join(__dirname, '..', 'uploads', 'receipts');
const LOGOS_DIR = path.join(__dirname, '..', 'uploads', 'logos');

if (!isServerlessOrSupabase) {
  fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
  fs.mkdirSync(LOGOS_DIR, { recursive: true });
}

function imageFileFilter(_req, file, cb) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (!allowed.includes(file.mimetype)) {
    return cb(new Error('Hanya file gambar JPG, PNG, atau WEBP yang diperbolehkan.'));
  }
  return cb(null, true);
}

function createUploader(targetDir, prefix) {
  const storage = isServerlessOrSupabase
    ? multer.memoryStorage()
    : multer.diskStorage({
        destination: (_req, _file, cb) => cb(null, targetDir),
        filename: (req, file, cb) => {
          const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
          const storePart = req.user?.store_id || 'store';
          cb(null, `${prefix}-${storePart}-${Date.now()}-${Math.round(Math.random() * 1e5)}${ext}`);
        },
      });

  return multer({
    storage,
    fileFilter: imageFileFilter,
    limits: { fileSize: 5 * 1024 * 1024 },
  });
}

export const uploadReceipt = createUploader(RECEIPTS_DIR, 'receipt');
export const uploadLogo = createUploader(LOGOS_DIR, 'logo');
