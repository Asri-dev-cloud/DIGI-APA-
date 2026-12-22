/**
 * Konfigurasi tema warna dominan per tab/modul SakuBumi + tombol aksen Pink.
 * - Beranda (all): Merah dominan + tombol Pink
 * - Kas (kas): Biru muda dominan + tombol Pink
 * - Buruan Sae (pos): Oranye dominan + tombol Pink
 * - Bank Sampah (bank_sampah): Hijau dominan + tombol Pink
 * - Data (master): Ungu dominan + tombol Pink
 */
export const TEMA_GRUP = {
  all: {
    key: 'all',
    label: 'Beranda',
    pageBg: 'bg-[#FFF5F5]',
    headerBg: 'bg-[#B91C1C]',
    stripGradient: 'from-[#7F1D1D] via-[#B91C1C] to-[#DC2626]',
    dominantText: 'text-[#B91C1C]',
    dominantBg: 'bg-[#B91C1C]',
    dominantSoftBg: 'bg-[#FEF2F2]',
    dominantSoftBorder: 'border-[#FECACA]',
    activeTabClass: 'bg-white text-[#B91C1C] shadow-xs',
    activeUnderline: 'bg-[#EC4899]',
    btnPink: 'bg-[#EC4899] hover:bg-[#DB2777] text-white',
    btnPinkSoft: 'bg-[#FDF2F8] text-[#DB2777] border-[#FBCFE8]',
    saldoCardBg: 'bg-gradient-to-br from-[#FCA5A5] via-[#F87171] to-[#EF4444]',
    saldoCardText: 'text-[#450A0A]',
    saldoCardSubText: 'text-[#7F1D1D]/90',
    saldoTrackBg: 'bg-[#7F1D1D]/20',
    saldoTrackFill: 'bg-[#7F1D1D]',
    overlay: 'bg-gradient-to-b from-[#7F1D1D]/40 via-transparent to-[#7F1D1D]/25',
  },
  kas: {
    key: 'kas',
    label: 'Kas',
    pageBg: 'bg-[#F0F9FF]',
    headerBg: 'bg-[#0284C7]',
    stripGradient: 'from-[#0369A1] via-[#0284C7] to-[#0EA5E9]',
    dominantText: 'text-[#0284C7]',
    dominantBg: 'bg-[#0284C7]',
    dominantSoftBg: 'bg-[#E0F2FE]',
    dominantSoftBorder: 'border-[#BAE6FD]',
    activeTabClass: 'bg-white text-[#0284C7] shadow-xs',
    activeUnderline: 'bg-[#EC4899]',
    btnPink: 'bg-[#EC4899] hover:bg-[#DB2777] text-white',
    btnPinkSoft: 'bg-[#FDF2F8] text-[#DB2777] border-[#FBCFE8]',
    saldoCardBg: 'bg-gradient-to-br from-[#BAE6FD] via-[#7DD3FC] to-[#38BDF8]',
    saldoCardText: 'text-[#0C4A6E]',
    saldoCardSubText: 'text-[#0369A1]/90',
    saldoTrackBg: 'bg-[#0C4A6E]/20',
    saldoTrackFill: 'bg-[#0C4A6E]',
    overlay: 'bg-gradient-to-b from-[#0369A1]/35 via-transparent to-[#0284C7]/25',
  },
  pos: {
    key: 'pos',
    label: 'Buruan Sae',
    pageBg: 'bg-[#FFF7ED]',
    headerBg: 'bg-[#EA580C]',
    stripGradient: 'from-[#C2410C] via-[#EA580C] to-[#F97316]',
    dominantText: 'text-[#EA580C]',
    dominantBg: 'bg-[#EA580C]',
    dominantSoftBg: 'bg-[#FFEDD5]',
    dominantSoftBorder: 'border-[#FED7AA]',
    activeTabClass: 'bg-white text-[#EA580C] shadow-xs',
    activeUnderline: 'bg-[#EC4899]',
    btnPink: 'bg-[#EC4899] hover:bg-[#DB2777] text-white',
    btnPinkSoft: 'bg-[#FDF2F8] text-[#DB2777] border-[#FBCFE8]',
    saldoCardBg: 'bg-gradient-to-br from-[#FED7AA] via-[#FDBA74] to-[#FB923C]',
    saldoCardText: 'text-[#7C2D12]',
    saldoCardSubText: 'text-[#9A3412]/90',
    saldoTrackBg: 'bg-[#7C2D12]/20',
    saldoTrackFill: 'bg-[#7C2D12]',
    overlay: 'bg-gradient-to-b from-[#9A3412]/30 via-transparent to-[#C2410C]/20',
  },
  bank_sampah: {
    key: 'bank_sampah',
    label: 'Bank Sampah',
    pageBg: 'bg-[#F0FDF4]',
    headerBg: 'bg-[#15803D]',
    stripGradient: 'from-[#14532D] via-[#15803D] to-[#16A34A]',
    dominantText: 'text-[#15803D]',
    dominantBg: 'bg-[#15803D]',
    dominantSoftBg: 'bg-[#DCFCE7]',
    dominantSoftBorder: 'border-[#BBF7D0]',
    activeTabClass: 'bg-white text-[#15803D] shadow-xs',
    activeUnderline: 'bg-[#EC4899]',
    btnPink: 'bg-[#EC4899] hover:bg-[#DB2777] text-white',
    btnPinkSoft: 'bg-[#FDF2F8] text-[#DB2777] border-[#FBCFE8]',
    saldoCardBg: 'bg-gradient-to-br from-[#BEF264] via-[#A3D929] to-[#84CC16]',
    saldoCardText: 'text-[#0F4C36]',
    saldoCardSubText: 'text-[#0F4C36]/85',
    saldoTrackBg: 'bg-[#0F4C36]/20',
    saldoTrackFill: 'bg-[#0F4C36]',
    overlay: 'bg-gradient-to-b from-[#14532D]/35 via-transparent to-[#15803D]/25',
  },
  master: {
    key: 'master',
    label: 'Data',
    pageBg: 'bg-[#FAF5FF]',
    headerBg: 'bg-[#7E22CE]',
    stripGradient: 'from-[#581C87] via-[#7E22CE] to-[#9333EA]',
    dominantText: 'text-[#7E22CE]',
    dominantBg: 'bg-[#7E22CE]',
    dominantSoftBg: 'bg-[#F3E8FF]',
    dominantSoftBorder: 'border-[#E9D5FF]',
    activeTabClass: 'bg-white text-[#7E22CE] shadow-xs',
    activeUnderline: 'bg-[#EC4899]',
    btnPink: 'bg-[#EC4899] hover:bg-[#DB2777] text-white',
    btnPinkSoft: 'bg-[#FDF2F8] text-[#DB2777] border-[#FBCFE8]',
    saldoCardBg: 'bg-gradient-to-br from-[#E9D5FF] via-[#D8B4FE] to-[#C084FC]',
    saldoCardText: 'text-[#3B0764]',
    saldoCardSubText: 'text-[#581C87]/90',
    saldoTrackBg: 'bg-[#3B0764]/20',
    saldoTrackFill: 'bg-[#3B0764]',
    overlay: 'bg-gradient-to-b from-[#581C87]/35 via-transparent to-[#7E22CE]/25',
  },
};

export function getThemeKeyByPath(pathname = '') {
  if (pathname.startsWith('/kas/')) return 'kas';
  if (pathname.startsWith('/pos/')) return 'pos';
  if (pathname.startsWith('/bank-sampah/')) return 'bank_sampah';
  if (pathname.startsWith('/master/')) return 'master';
  return 'all';
}

export function getThemeByKey(key = 'all') {
  return TEMA_GRUP[key] || TEMA_GRUP.all;
}
