import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME = new Map([
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 }, // Maks 4 MB (aman untuk batas body Vercel 4.5 MB)
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error('Format file harus berupa gambar (JPG, PNG, WebP, atau GIF).'));
    }
    cb(null, true);
  },
});

export function handleMulterUpload(req, res, next) {
  uploadMiddleware.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Gagal memproses file upload.',
      });
    }
    next();
  });
}

function sanitizeFolder(raw) {
  const cleaned = String(raw || 'umum')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  return cleaned || 'umum';
}

export async function uploadImage(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File gambar wajib dikirim pada field "file".',
      });
    }

    const folder = sanitizeFolder(req.body?.folder || req.query?.folder);
    const ext = ALLOWED_MIME.get(req.file.mimetype) || 'jpg';
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
    const objectPath = `${folder}/${uniqueName}`;

    const supabaseUrl = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
    const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const bucket = String(process.env.SUPABASE_STORAGE_BUCKET || 'uploads').trim();

    if (supabaseUrl && serviceKey) {
      const uploadUrl = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`;
      const response = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          'Content-Type': req.file.mimetype,
          'x-upsert': 'true',
        },
        body: req.file.buffer,
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('Supabase Storage upload error:', response.status, errText);
        return res.status(502).json({
          success: false,
          message: `Gagal mengunggah gambar ke Supabase Storage (${response.status}).`,
        });
      }

      const publicUrl = `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath}`;
      return res.status(201).json({
        success: true,
        data: {
          url: publicUrl,
          path: objectPath,
          storage: 'supabase',
        },
      });
    }

    if (process.env.VERCEL) {
      return res.status(503).json({
        success: false,
        message: 'SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diatur di Environment Variables Vercel.',
      });
    }

    // Fallback penyimpanan lokal saat development (non-Vercel)
    const targetDir = path.join(__dirname, '..', 'uploads', folder);
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, uniqueName), req.file.buffer);

    return res.status(201).json({
      success: true,
      data: {
        url: `/uploads/${folder}/${uniqueName}`,
        path: objectPath,
        storage: 'local',
      },
    });
  } catch (error) {
    console.error('uploadImage error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengunggah gambar.',
    });
  }
}
