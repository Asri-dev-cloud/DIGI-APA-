-- ============================================================================
-- RESET DATA SAKUBUMI — MULAI DARI NOL (0)
-- Aman dijalankan di Supabase SQL Editor (atomik dalam BEGIN ... COMMIT).
--
-- YANG TETAP DISIMPAN:
--   - produk        (katalog & stok produk panen Buruan Hade)
--   - jenis_sampah  (master harga & kategori Bank Sampah)
--   - akun          (hanya role ADMIN & PENDAMPING_ADMIN)
--   - dompet        (di-reset menjadi tepat 4 dompet default, semua saldo = 0)
--
-- YANG DIKOSONGKAN (mulai dari 0, ID reset ke 1):
--   - warga, kontak
--   - transaksi_kas, pesanan, pesanan_item
--   - hutang_piutang, cicilan_hutang
--   - setoran_sampah, setoran_item, tarik_sampah, mutasi_sampah, jual_sampah
--   - akun dengan role = 'WARGA'
-- ============================================================================

BEGIN;

-- 1. Kosongkan semua tabel transaksi, warga, kontak, dan dompet
--    (otomatis melewati tabel jika suatu saat belum dibuat, agar tidak error)
DO $$
DECLARE
  target_tables TEXT[] := ARRAY[
    'transaksi_kas',
    'pesanan_item',
    'pesanan',
    'cicilan_hutang',
    'hutang_piutang',
    'setoran_item',
    'setoran_sampah',
    'tarik_sampah',
    'mutasi_sampah',
    'jual_sampah',
    'kontak',
    'warga',
    'dompet'
  ];
  tbl TEXT;
  existing_list TEXT := '';
BEGIN
  FOREACH tbl IN ARRAY target_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      IF existing_list <> '' THEN
        existing_list := existing_list || ', ';
      END IF;
      existing_list := existing_list || format('public.%I', tbl);
    END IF;
  END LOOP;

  IF existing_list <> '' THEN
    EXECUTE 'TRUNCATE TABLE ' || existing_list || ' RESTART IDENTITY CASCADE';
    RAISE NOTICE 'Truncated tables: %', existing_list;
  END IF;
END $$;

-- 2. Hapus akun role WARGA saja (ADMIN & PENDAMPING_ADMIN tetap aman)
DELETE FROM public.akun WHERE role = 'WARGA';
UPDATE public.akun SET warga_id = NULL WHERE warga_id IS NOT NULL;

-- 3. Isi ulang tepat 4 dompet default SakuBumi dengan saldo Rp 0
INSERT INTO public.dompet (nama_akun, jenis, unit_usaha, nomor_rekening, saldo_saat_ini, is_default)
VALUES
  ('Tunai Mart',        'TUNAI',   'MART',        '-',               0, TRUE),
  ('QRIS Mart',         'EWALLET', 'MART',        'QRIS-MART',       0, TRUE),
  ('Tunai Bank Sampah', 'TUNAI',   'BANK_SAMPAH', '-',               0, TRUE),
  ('QRIS Bank Sampah',  'EWALLET', 'BANK_SAMPAH', 'QRIS-BANKSAMPAH', 0, TRUE);

COMMIT;

-- Cek cepat hasil reset (opsional):
-- SELECT 'dompet' AS tabel, COUNT(*) AS jumlah FROM public.dompet
-- UNION ALL SELECT 'produk', COUNT(*) FROM public.produk
-- UNION ALL SELECT 'jenis_sampah', COUNT(*) FROM public.jenis_sampah
-- UNION ALL SELECT 'akun_admin_pendamping', COUNT(*) FROM public.akun WHERE role IN ('ADMIN', 'PENDAMPING_ADMIN')
-- UNION ALL SELECT 'warga', COUNT(*) FROM public.warga
-- UNION ALL SELECT 'transaksi_kas', COUNT(*) FROM public.transaksi_kas;
