/**
 * Normalisasi nomor HP Indonesia menjadi format internasional (62xxx).
 */
export function normalizePhoneToIntl(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

/**
 * Deteksi perangkat mobile (Android / iOS) agar langsung membuka aplikasi WhatsApp,
 * bukan halaman web api.whatsapp.com.
 */
export function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') {
    return navigator.userAgentData.mobile;
  }
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
}

/**
 * Bangun URL WhatsApp:
 * - Di mobile: gunakan skema `whatsapp://send` agar langsung membuka aplikasi WhatsApp.
 * - Di desktop: gunakan `https://wa.me/...`.
 */
export function buildWhatsAppUrl(phone, message = '') {
  const intl = normalizePhoneToIntl(phone);
  if (!intl) return '';
  const textParam = message ? `&text=${encodeURIComponent(message)}` : '';
  if (isMobileDevice()) {
    return `whatsapp://send?phone=${intl}${textParam}`;
  }
  return `https://wa.me/${intl}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

/**
 * Buka chat WhatsApp dengan aman di mobile maupun desktop.
 */
export function openWhatsApp(phone, message = '') {
  const url = buildWhatsAppUrl(phone, message);
  if (!url) return false;
  if (isMobileDevice()) {
    window.location.href = url;
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  return true;
}
