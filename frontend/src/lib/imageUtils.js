import { api, API_BASE_URL } from './klienApi';

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Resize and compress an image File into a lightweight JPEG data URL.
 */
export function compressImageToDataUrl(file, maxSize = 640, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, atau WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Kompres gambar lalu unggah ke /api/upload (Supabase Storage di cloud / lokal disk).
 * Jika cloud storage belum dikonfigurasi, otomatis fallback ke Data URL agar tetap tersimpan.
 */
export async function uploadOrCompressImage(file, folder = 'produk') {
  const dataUrl = await compressImageToDataUrl(file);
  try {
    const blob = dataUrlToBlob(dataUrl);
    const formData = new FormData();
    formData.append('folder', folder);
    formData.append('file', blob, `${folder}-${Date.now()}.jpg`);

    const res = await api.post('/upload', formData);
    const uploadedUrl = res?.data?.data?.url;
    if (!uploadedUrl) return dataUrl;

    if (uploadedUrl.startsWith('/uploads/') && API_BASE_URL.startsWith('http')) {
      return `${new URL(API_BASE_URL).origin}${uploadedUrl}`;
    }
    return uploadedUrl;
  } catch {
    return dataUrl;
  }
}
