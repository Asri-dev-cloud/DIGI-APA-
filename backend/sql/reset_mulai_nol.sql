-- ============================================================================
-- RESET DATA SAKUBUMI — MULAI DARI NOL (0)
-- Jalankan di Supabase SQL Editor.
--
-- YANG TETAP DISIMPAN:
--   - produk        (katalog POS Buruan Hade)
--   - jenis_sampah  (katalog Bank Sampah)
--   - akun          (hanya role ADMIN & PENDAMPING_ADMIN)
--   - dompet        (di-reset jadi 4 dompet default saja, semua saldo = 0)
--
-- YANG DIKOSONGKAN (mulai dari 0, ID reset ke 1):
--   - warga, kontak
--   - transaksi_kas, pesanan, pesanan_item
--   - hutang_piutang, cicilan_hutang, anggaran, tagihan_rutin
--   - penjualan, penjualan_item
--   - setoran_sampah, setoran_item, tarik_sampah, mutasi_sampah, jual_sampah
--   - akun dengan role = 'WARGA'
-- ============================================================================

BEGIN;

-- 1. Kosongkan semua data transaksi, warga, dan kontak
TRUNCATE TABLE
  transaksi_kas,
  pesanan_item,
  pesanan,
  cicilan_hutang,
  hutang_piutang,
  anggaran,
  tagihan_rutin,
  penjualan_item,
  penjualan,
  setoran_item,
  setoran_sampah,
  tarik_sampah,
  mutasi_sampah,
  jual_sampah,
  kontak,
  warga,
  dompet
RESTART IDENTITY CASCADE;

-- 2. Hapus akun warga saja (sisakan ADMIN dan PENDAMPING_ADMIN)
DELETE FROM akun WHERE role = 'WARGA';
UPDATE akun SET warga_id = NULL WHERE warga_id IS NOT NULL;

-- 3. Isi ulang tepat 4 dompet default SakuBumi dengan saldo 0
--    (Kas Tunai Buruan Hade & QRIS / Rekening Bumi Hade otomatis terhapus)
INSERT INTO dompet (nama_akun, jenis, unit_usaha, nomor_rekening, saldo_saat_ini, is_default)
VALUES
  ('Tunai Mart',        'TUNAI',   'MART',        '-',               0, TRUE),
  ('QRIS Mart',         'EWALLET', 'MART',        'QRIS-MART',       0, TRUE),
  ('Tunai Bank Sampah', 'TUNAI',   'BANK_SAMPAH', '-',               0, TRUE),
  ('QRIS Bank Sampah',  'EWALLET', 'BANK_SAMPAH', 'QRIS-BANKSAMPAH', 0, TRUE);

COMMIT;

-- Cek hasil: dompet harus berisi tepat 4 baris dengan saldo 0
-- SELECT id, nama_akun, jenis, unit_usaha, saldo_saat_ini FROM dompet ORDER BY id;
