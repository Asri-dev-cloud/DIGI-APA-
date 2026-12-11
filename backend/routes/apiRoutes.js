import { Router } from 'express';
import { authenticate, requireAdmin, requireModule } from '../middleware/autentikasi.js';
import { getMe, login, register, updatePassword } from '../controllers/kontrolerAuth.js';
import { createUser, listUsers, updateUser } from '../controllers/kontrolerPengguna.js';
import {
  createKontak,
  createWarga,
  deleteKontak,
  listKontak,
  listWarga,
  updateKontak,
  updateWarga,
} from '../controllers/kontrolerWargaKontak.js';
import {
  bayarCicilanHutangPiutang,
  bayarTagihanRutin,
  catatHutangPesanan,
  createAkun,
  createHutangPiutang,
  createPesanan,
  createTagihanRutin,
  createTransaksi,
  deleteAkun,
  deleteAnggaran,
  exportLaporanExcel,
  getDashboardSummary,
  getLaporanKeuangan,
  listAkun,
  listAnggaran,
  listHutangPiutang,
  listPesanan,
  listTagihanRutin,
  listTransaksi,
  lunasiPesanan,
  transferAntarAkun,
  updateAkun,
  updateStatusPesanan,
  upsertAnggaran,
} from '../controllers/kontrolerKas.js';
import { checkoutPos, createProduk, deleteProduk, listPenjualan, listProduk, updateProduk } from '../controllers/kontrolerPos.js';
import {
  createJualPengepul,
  createKategoriSampah,
  createPenarikan,
  createSetoran,
  deleteKategoriSampah,
  listJualPengepul,
  listKategoriSampah,
  listPenarikan,
  listSetoran,
  updateKategoriSampah,
} from '../controllers/kontrolerBankSampah.js';
import {
  createPesananWarga,
  getTabunganPribadi,
  listPesananWarga,
  listProdukWarga,
  tarikDanaWarga,
} from '../controllers/kontrolerPortalWarga.js';
import { handleMulterUpload, uploadImage } from '../controllers/kontrolerUpload.js';

const router = Router();

// === PUBLIK ===
router.post('/auth/login', login);
router.post('/auth/register', register);
router.get('/public/harga-sampah', (req, res, next) => {
  req.query.aktif = 'true';
  return listKategoriSampah(req, res, next);
});

// === TERPROTEKSI ===
router.use(authenticate);

router.get('/auth/me', getMe);
router.put('/auth/password', updatePassword);

// Upload Gambar (Supabase Storage di Cloud / folder lokal saat dev)
router.post('/upload', handleMulterUpload, uploadImage);

// Portal Pribadi Warga (Read Tabungan Sendiri & Belanja/Pesan Panen)
router.get('/warga-portal/tabungan', getTabunganPribadi);
router.post('/warga-portal/tarik-dana', tarikDanaWarga);
router.get('/warga-portal/produk', listProdukWarga);
router.get('/warga-portal/pesanan', listPesananWarga);
router.post('/warga-portal/pesanan', createPesananWarga);

router.get('/dashboard', requireModule('KAS', 'POS', 'BANK_SAMPAH'), getDashboardSummary);

// Pengguna (Hanya ADMIN utama)
router.get('/users', requireAdmin, listUsers);
router.post('/users', requireAdmin, createUser);
router.put('/users/:id', requireAdmin, updateUser);

// Warga & Kontak (Hanya Pengurus/Admin)
router.get('/warga', requireModule('BANK_SAMPAH', 'KAS', 'POS'), listWarga);
router.post('/warga', requireModule('BANK_SAMPAH', 'KAS', 'POS'), createWarga);
router.put('/warga/:id', requireModule('BANK_SAMPAH', 'KAS', 'POS'), updateWarga);

router.get('/kontak', requireModule('KAS', 'POS', 'BANK_SAMPAH'), listKontak);
router.post('/kontak', requireModule('KAS', 'POS', 'BANK_SAMPAH'), createKontak);
router.put('/kontak/:id', requireModule('KAS', 'POS', 'BANK_SAMPAH'), updateKontak);
router.delete('/kontak/:id', requireModule('KAS', 'POS', 'BANK_SAMPAH'), deleteKontak);

// Kas & Keuangan
router.get('/kas/akun', requireModule('KAS', 'POS', 'BANK_SAMPAH'), listAkun);
router.post('/kas/akun', requireModule('KAS', 'POS', 'BANK_SAMPAH'), createAkun);
router.put('/kas/akun/:id', requireModule('KAS', 'POS', 'BANK_SAMPAH'), updateAkun);
router.delete('/kas/akun/:id', requireModule('KAS', 'POS', 'BANK_SAMPAH'), deleteAkun);
router.post('/kas/akun/transfer', requireModule('KAS', 'POS', 'BANK_SAMPAH'), transferAntarAkun);

router.get('/kas/transaksi', requireModule('KAS'), listTransaksi);
router.post('/kas/transaksi', requireModule('KAS'), createTransaksi);

router.get('/kas/pesanan', requireModule('KAS'), listPesanan);
router.post('/kas/pesanan', requireModule('KAS'), createPesanan);
router.post('/kas/pesanan/:id/lunasi', requireModule('KAS'), lunasiPesanan);
router.post('/kas/pesanan/:id/hutang', requireModule('KAS'), catatHutangPesanan);
router.patch('/kas/pesanan/:id/status', requireModule('KAS'), updateStatusPesanan);

router.get('/kas/hutang-piutang', requireModule('KAS'), listHutangPiutang);
router.post('/kas/hutang-piutang', requireModule('KAS'), createHutangPiutang);
router.post('/kas/hutang-piutang/:id/bayar', requireModule('KAS'), bayarCicilanHutangPiutang);

router.get('/kas/anggaran', requireModule('KAS'), listAnggaran);
router.post('/kas/anggaran', requireModule('KAS'), upsertAnggaran);
router.delete('/kas/anggaran/:id', requireModule('KAS'), deleteAnggaran);

router.get('/kas/tagihan-rutin', requireModule('KAS'), listTagihanRutin);
router.post('/kas/tagihan-rutin', requireModule('KAS'), createTagihanRutin);
router.post('/kas/tagihan-rutin/:id/bayar', requireModule('KAS'), bayarTagihanRutin);

router.get('/kas/laporan', requireModule('KAS'), getLaporanKeuangan);
router.get('/kas/laporan/excel', requireModule('KAS'), exportLaporanExcel);

// POS Buruan Hade
router.get('/pos/produk', requireModule('POS', 'KAS'), listProduk);
router.post('/pos/produk', requireModule('POS'), createProduk);
router.put('/pos/produk/:id', requireModule('POS'), updateProduk);
router.delete('/pos/produk/:id', requireModule('POS'), deleteProduk);
router.post('/pos/checkout', requireModule('POS'), checkoutPos);
router.get('/pos/penjualan', requireModule('POS', 'KAS'), listPenjualan);

// Bank Sampah
router.get('/bank-sampah/kategori', requireModule('BANK_SAMPAH'), listKategoriSampah);
router.post('/bank-sampah/kategori', requireModule('BANK_SAMPAH'), createKategoriSampah);
router.put('/bank-sampah/kategori/:id', requireModule('BANK_SAMPAH'), updateKategoriSampah);
router.delete('/bank-sampah/kategori/:id', requireModule('BANK_SAMPAH'), deleteKategoriSampah);

router.get('/bank-sampah/setoran', requireModule('BANK_SAMPAH'), listSetoran);
router.post('/bank-sampah/setoran', requireModule('BANK_SAMPAH'), createSetoran);

router.get('/bank-sampah/penarikan', requireModule('BANK_SAMPAH'), listPenarikan);
router.post('/bank-sampah/penarikan', requireModule('BANK_SAMPAH'), createPenarikan);

router.get('/bank-sampah/jual-pengepul', requireModule('BANK_SAMPAH'), listJualPengepul);
router.post('/bank-sampah/jual-pengepul', requireModule('BANK_SAMPAH'), createJualPengepul);

export default router;
