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
--    Jika nama tujuan sudah dipakai tabel sisa aplikasi lama ("SURABI BODOGOL"),
--    tabel sisa lama tersebut akan di-DROP dulu secara otomatis.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  -- Format: {nama_lama_sakubumi, nama_baru_sakubumi, kolom_khas_sakubumi}
  pairs TEXT[][] := ARRAY[
    ARRAY['users',                'akun',           'izin_modul'],
    ARRAY['kas_akun',             'dompet',         'nama_akun'],
    ARRAY['kas_transaksi',        'transaksi_kas',  'sumber_modul'],
    ARRAY['kas_pesanan',          'pesanan',        'no_pesanan'],
    ARRAY['kas_pesanan_detail',   'pesanan_item',   'pesanan_id'],
    ARRAY['kas_hutang_piutang',   'hutang_piutang', 'sumber_modul'],
    ARRAY['kas_cicilan_hp',       'cicilan_hutang', 'hutang_piutang_id'],
    ARRAY['kas_anggaran',         'anggaran',       'periode_bulan'],
    ARRAY['kas_tagihan_rutin',    'tagihan_rutin',  'kategori_kas'],
    ARRAY['pos_produk',           'produk',         'kode_produk'],
    ARRAY['pos_penjualan',        'penjualan',      'no_struk'],
    ARRAY['pos_penjualan_detail', 'penjualan_item', 'penjualan_id'],
    ARRAY['bs_kategori_sampah',   'jenis_sampah',   'harga_pengepul'],
    ARRAY['bs_setoran',           'setoran_sampah', 'no_nota'],
    ARRAY['bs_setoran_detail',    'setoran_item',   'setoran_id'],
    ARRAY['bs_penarikan',         'tarik_sampah',   'no_penarikan'],
    ARRAY['bs_mutasi_saldo',      'mutasi_sampah',  'saldo_sebelum'],
    ARRAY['bs_jual_pengepul',     'jual_sampah',    'nama_pengepul']
  ];
  i INT;
  old_name TEXT;
  new_name TEXT;
  sig_col  TEXT;
  is_sakubumi BOOLEAN;
BEGIN
  FOR i IN 1 .. array_length(pairs, 1) LOOP
    old_name := pairs[i][1];
    new_name := pairs[i][2];
    sig_col  := pairs[i][3];

    IF to_regclass('public.' || old_name) IS NOT NULL THEN
      -- Jika tabel tujuan sudah ada, cek apakah itu tabel sisa aplikasi lama
      IF to_regclass('public.' || new_name) IS NOT NULL THEN
        SELECT EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = new_name
            AND column_name = sig_col
        ) INTO is_sakubumi;

        IF NOT is_sakubumi THEN
          EXECUTE format('DROP TABLE public.%I CASCADE', new_name);
          RAISE NOTICE 'Dropped old non-SakuBumi table: %', new_name;
        END IF;
      END IF;

      IF to_regclass('public.' || new_name) IS NULL THEN
        EXECUTE format('ALTER TABLE public.%I RENAME TO %I', old_name, new_name);
        RAISE NOTICE 'Renamed % -> %', old_name, new_name;
      END IF;
    END IF;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 3. RAPIKAN INDEX & TRIGGER UPDATED_AT (AMAN JIKA ADA TABEL YANG BELUM ADA)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.transaksi_kas') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_transaksi_kas_tanggal ON transaksi_kas(tanggal);
    CREATE INDEX IF NOT EXISTS idx_transaksi_kas_akun ON transaksi_kas(akun_id);
  END IF;
  IF to_regclass('public.pesanan') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_pesanan_status ON pesanan(status_bayar, status_pesanan);
  END IF;
  IF to_regclass('public.penjualan') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_penjualan_tanggal ON penjualan(tanggal);
  END IF;
  IF to_regclass('public.setoran_sampah') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_setoran_sampah_warga ON setoran_sampah(warga_id);
  END IF;
  IF to_regclass('public.mutasi_sampah') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_mutasi_sampah_warga ON mutasi_sampah(warga_id);
  END IF;
END $$;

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

DO $$
DECLARE
  trg_pairs TEXT[][] := ARRAY[
    ARRAY['akun',           'trg_users_updated_at',             'trg_akun_updated_at'],
    ARRAY['warga',          'trg_warga_updated_at',             'trg_warga_updated_at'],
    ARRAY['kontak',         'trg_kontak_updated_at',            'trg_kontak_updated_at'],
    ARRAY['dompet',         'trg_kas_akun_updated_at',          'trg_dompet_updated_at'],
    ARRAY['pesanan',        'trg_kas_pesanan_updated_at',       'trg_pesanan_updated_at'],
    ARRAY['hutang_piutang', 'trg_kas_hutang_piutang_updated_at','trg_hutang_piutang_updated_at'],
    ARRAY['anggaran',       'trg_kas_anggaran_updated_at',      'trg_anggaran_updated_at'],
    ARRAY['tagihan_rutin',  'trg_kas_tagihan_rutin_updated_at', 'trg_tagihan_rutin_updated_at'],
    ARRAY['produk',         'trg_pos_produk_updated_at',        'trg_produk_updated_at'],
    ARRAY['jenis_sampah',   'trg_bs_kategori_sampah_updated_at','trg_jenis_sampah_updated_at']
  ];
  i INT;
  tbl TEXT;
  old_trg TEXT;
  new_trg TEXT;
BEGIN
  FOR i IN 1 .. array_length(trg_pairs, 1) LOOP
    tbl     := trg_pairs[i][1];
    old_trg := trg_pairs[i][2];
    new_trg := trg_pairs[i][3];

    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', old_trg, tbl);
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', new_trg, tbl);
      EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', new_trg, tbl);
    END IF;
  END LOOP;
END $$;

COMMIT;

-- ----------------------------------------------------------------------------
-- CEK HASIL: Jalankan query ini untuk memastikan hanya 20 tabel SakuBumi tersisa
-- ----------------------------------------------------------------------------
-- SELECT table_name
-- FROM information_schema.tables
-- WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
-- ORDER BY table_name;
