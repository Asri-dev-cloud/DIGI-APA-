import path from 'path';

/**
 * Simpan file upload ke Supabase Storage (jika dikonfigurasi),
 * local disk path (jika menggunakan multer.diskStorage),
 * atau fallback data URL base64 di environment serverless tanpa Supabase Storage.
 */
export async function saveUploadedFile(file, folder = 'receipts', storeId = 'store') {
  if (!file) return null;

  // Local diskStorage (development)
  if (file.filename) {
    return `/uploads/${folder}/${file.filename}`;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'uploads';

  if (supabaseUrl && serviceKey && file.buffer) {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    const fileName = `${folder}-${storeId}-${Date.now()}-${Math.round(Math.random() * 1e5)}${ext}`;
    const objectPath = `${folder}/${fileName}`;

    const res = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': file.mimetype || 'application/octet-stream',
        'x-upsert': 'true',
      },
      body: file.buffer,
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gagal upload ke Supabase Storage: ${res.status} ${errText}`);
    }

    return `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;
  }

  // Fallback untuk serverless tanpa Supabase Storage
  if (file.buffer) {
    const base64 = file.buffer.toString('base64');
    return `data:${file.mimetype || 'image/png'};base64,${base64}`;
  }

  return null;
}
