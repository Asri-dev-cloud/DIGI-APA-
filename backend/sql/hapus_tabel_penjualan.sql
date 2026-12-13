-- ============================================================================
-- HAPUS TABEL KASIR POS YANG TIDAK DIPAKAI (penjualan & penjualan_item)
-- Jalankan SEKALI di Supabase SQL Editor.
--
-- Tabel yang TETAP DIPAKAI:
--   - produk         (Stok Produk Panen admin & Mart/Belanja warga)
--   - pesanan        (Pencatatan Pesanan admin & Riwayat Pesanan warga)
--   - pesanan_item   (Rincian barang di setiap pesanan)
-- ============================================================================

DROP TABLE IF EXISTS penjualan_item CASCADE;
DROP TABLE IF EXISTS penjualan CASCADE;
DROP INDEX IF EXISTS idx_penjualan_tanggal;
