-- ============================================================================
-- MIGRASI RAPIKAN DATABASE SUPABASE - SAKUBUMI (BUMI HADE)
-- Jalankan SEKALI di Supabase SQL Editor.
--
-- Yang dilakukan script ini:
--   1. HAPUS (DROP) 8 tabel sisa aplikasi lama ("SURABI BODOGOL") yang tidak
--      dipakai sama sekali oleh SakuBumi.
--   2. GANTI NAMA (RENAME) tabel SakuBumi ke nama Bahasa Indonesia yang singkat
--      dan mudah diingat — SEMUA DATA LAMA TETAP AMAN (tidak terhapus).
--   3. Rapikan index & trigger updated_at agar mengikuti nama tabel baru.
--
-- Catatan: Cek daftar tabel di Supabase Table Editor. Jika di atas
-- "kas_tagihan_rutin" masih ada tabel sisa aplikasi lama lainnya (yang tidak
-- masuk daftar 20 tabel SakuBumi di bawah), bisa di-DROP manual juga.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. HAPUS TABEL SISA APLIKASI LAMA (TIDAK DIPAKAI SAKUBUMI)
--    PENTING: tagihan_rutin lama wajib di-drop dulu sebelum kas_tagihan_rutin
--    diganti nama menjadi tagihan_rutin.
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS pembayaran_hutang CASCADE;
DROP TABLE IF EXISTS keuangan_pribadi CASCADE;
DROP TABLE IF EXISTS log_audit CASCADE;
DROP TABLE IF EXISTS transaksi CASCADE;
DROP TABLE IF EXISTS tagihan_rutin CASCADE;
DROP TABLE IF EXISTS kategori CASCADE;
DROP TABLE IF EXISTS pengguna CASCADE;
DROP TABLE IF EXISTS toko CASCADE;

-- ----------------------------------------------------------------------------
-- 2. GANTI NAMA TABEL SAKUBUMI (AMAN — HANYA JIKA TABEL LAMA MASIH ADA)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  pairs TEXT[][] := ARRAY[
    ARRAY['users',                'akun'],
    ARRAY['kas_akun',             'dompet'],
    ARRAY['kas_transaksi',        'transaksi_kas'],
    ARRAY['kas_pesanan',          'pesanan'],
    ARRAY['kas_pesanan_detail',   'pesanan_item'],
    ARRAY['kas_hutang_piutang',   'hutang_piutang'],
    ARRAY['kas_cicilan_hp',       'cicilan_hutang'],
    ARRAY['kas_anggaran',         'anggaran'],
    ARRAY['kas_tagihan_rutin',    'tagihan_rutin'],
    ARRAY['pos_produk',           'produk'],
    ARRAY['pos_penjualan',        'penjualan'],
    ARRAY['pos_penjualan_detail', 'penjualan_item'],
    ARRAY['bs_kategori_sampah',   'jenis_sampah'],
    ARRAY['bs_setoran',           'setoran_sampah'],
    ARRAY['bs_setoran_detail',    'setoran_item'],
    ARRAY['bs_penarikan',         'tarik_sampah'],
    ARRAY['bs_mutasi_saldo',      'mutasi_sampah'],
    ARRAY['bs_jual_pengepul',     'jual_sampah']
  ];
  i INT;
  old_name TEXT;
  new_name TEXT;
BEGIN
  FOR i IN 1 .. array_length(pairs, 1) LOOP
    old_name := pairs[i][1];
    new_name := pairs[i][2];

    IF to_regclass('public.' || old_name) IS NOT NULL
       AND to_regclass('public.' || new_name) IS NULL THEN
      EXECUTE format('ALTER TABLE public.%I RENAME TO %I', old_name, new_name);
      RAISE NOTICE 'Renamed % -> %', old_name, new_name;
    END IF;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 3. RAPIKAN INDEX & TRIGGER UPDATED_AT
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_transaksi_kas_tanggal ON transaksi_kas(tanggal);
CREATE INDEX IF NOT EXISTS idx_transaksi_kas_akun ON transaksi_kas(akun_id);
CREATE INDEX IF NOT EXISTS idx_pesanan_status ON pesanan(status_bayar, status_pesanan);
CREATE INDEX IF NOT EXISTS idx_penjualan_tanggal ON penjualan(tanggal);
CREATE INDEX IF NOT EXISTS idx_setoran_sampah_warga ON setoran_sampah(warga_id);
CREATE INDEX IF NOT EXISTS idx_mutasi_sampah_warga ON mutasi_sampah(warga_id);

DROP INDEX IF EXISTS idx_kas_transaksi_tanggal;
DROP INDEX IF EXISTS idx_kas_transaksi_akun;
DROP INDEX IF EXISTS idx_kas_pesanan_status;
DROP INDEX IF EXISTS idx_pos_penjualan_tanggal;
DROP INDEX IF EXISTS idx_bs_setoran_warga;
DROP INDEX IF EXISTS idx_bs_mutasi_warga;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON akun;
DROP TRIGGER IF EXISTS trg_akun_updated_at ON akun;
CREATE TRIGGER trg_akun_updated_at BEFORE UPDATE ON akun FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_warga_updated_at ON warga;
CREATE TRIGGER trg_warga_updated_at BEFORE UPDATE ON warga FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kontak_updated_at ON kontak;
CREATE TRIGGER trg_kontak_updated_at BEFORE UPDATE ON kontak FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_akun_updated_at ON dompet;
DROP TRIGGER IF EXISTS trg_dompet_updated_at ON dompet;
CREATE TRIGGER trg_dompet_updated_at BEFORE UPDATE ON dompet FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_pesanan_updated_at ON pesanan;
DROP TRIGGER IF EXISTS trg_pesanan_updated_at ON pesanan;
CREATE TRIGGER trg_pesanan_updated_at BEFORE UPDATE ON pesanan FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_hutang_piutang_updated_at ON hutang_piutang;
DROP TRIGGER IF EXISTS trg_hutang_piutang_updated_at ON hutang_piutang;
CREATE TRIGGER trg_hutang_piutang_updated_at BEFORE UPDATE ON hutang_piutang FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_anggaran_updated_at ON anggaran;
DROP TRIGGER IF EXISTS trg_anggaran_updated_at ON anggaran;
CREATE TRIGGER trg_anggaran_updated_at BEFORE UPDATE ON anggaran FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_tagihan_rutin_updated_at ON tagihan_rutin;
DROP TRIGGER IF EXISTS trg_tagihan_rutin_updated_at ON tagihan_rutin;
CREATE TRIGGER trg_tagihan_rutin_updated_at BEFORE UPDATE ON tagihan_rutin FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_pos_produk_updated_at ON produk;
DROP TRIGGER IF EXISTS trg_produk_updated_at ON produk;
CREATE TRIGGER trg_produk_updated_at BEFORE UPDATE ON produk FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_bs_kategori_sampah_updated_at ON jenis_sampah;
DROP TRIGGER IF EXISTS trg_jenis_sampah_updated_at ON jenis_sampah;
CREATE TRIGGER trg_jenis_sampah_updated_at BEFORE UPDATE ON jenis_sampah FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;

-- ----------------------------------------------------------------------------
-- CEK HASIL: Jalankan query ini untuk memastikan hanya 20 tabel SakuBumi tersisa
-- ----------------------------------------------------------------------------
-- SELECT table_name
-- FROM information_schema.tables
-- WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
-- ORDER BY table_name;
