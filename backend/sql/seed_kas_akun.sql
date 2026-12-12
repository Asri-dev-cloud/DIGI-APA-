-- Seed Dompet / Akun Kas Default SakuBumi (PostgreSQL / Supabase)
INSERT INTO kas_akun (nama_akun, jenis, unit_usaha, nomor_rekening, saldo_saat_ini, is_default)
SELECT 'Tunai Mart', 'TUNAI', 'MART', '-', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM kas_akun WHERE nama_akun = 'Tunai Mart');

INSERT INTO kas_akun (nama_akun, jenis, unit_usaha, nomor_rekening, saldo_saat_ini, is_default)
SELECT 'QRIS Mart', 'EWALLET', 'MART', 'QRIS-MART', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM kas_akun WHERE nama_akun = 'QRIS Mart');

INSERT INTO kas_akun (nama_akun, jenis, unit_usaha, nomor_rekening, saldo_saat_ini, is_default)
SELECT 'Tunai Bank Sampah', 'TUNAI', 'BANK_SAMPAH', '-', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM kas_akun WHERE nama_akun = 'Tunai Bank Sampah');

INSERT INTO kas_akun (nama_akun, jenis, unit_usaha, nomor_rekening, saldo_saat_ini, is_default)
SELECT 'QRIS Bank Sampah', 'EWALLET', 'BANK_SAMPAH', 'QRIS-BANKSAMPAH', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM kas_akun WHERE nama_akun = 'QRIS Bank Sampah');
