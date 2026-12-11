-- Seed Dompet / Akun Kas Default SakuBumi (PostgreSQL / Supabase)
INSERT INTO kas_akun (nama_akun, jenis, nomor_rekening, saldo_saat_ini)
SELECT 'Kas Tunai Buruan Hade', 'TUNAI', '-', 0
WHERE NOT EXISTS (SELECT 1 FROM kas_akun WHERE nama_akun = 'Kas Tunai Buruan Hade');

INSERT INTO kas_akun (nama_akun, jenis, nomor_rekening, saldo_saat_ini)
SELECT 'QRIS / Rekening Bumi Hade', 'EWALLET', 'QRIS-BUMIHADE', 0
WHERE NOT EXISTS (SELECT 1 FROM kas_akun WHERE nama_akun = 'QRIS / Rekening Bumi Hade');
