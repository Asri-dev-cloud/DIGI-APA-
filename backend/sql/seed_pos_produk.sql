-- Seed 13 Produk Panen Buruan Hade (PostgreSQL / Supabase)
INSERT INTO pos_produk (kode_produk, nama_produk, kategori, satuan, harga_jual, stok, gambar_url, status_aktif)
VALUES
  ('PRD-001', 'Terong', 'Sayuran', 'Kg', 15000, 10, NULL, TRUE),
  ('PRD-002', 'Ayam', 'Olahan', 'Kg', 72000, 10, NULL, TRUE),
  ('PRD-003', 'Jagung Ketan', 'Sayuran', 'Bungkus', 20000, 10, NULL, TRUE),
  ('PRD-004', 'Pepaya', 'Buah', 'Kg', 15000, 10, NULL, TRUE),
  ('PRD-005', 'Cabe', 'Sayuran', 'Ons', 7000, 10, NULL, TRUE),
  ('PRD-006', 'Pakcoy', 'Sayuran', 'Bungkus', 10000, 10, NULL, TRUE),
  ('PRD-007', 'Bayam', 'Sayuran', 'Bungkus', 10000, 10, NULL, TRUE),
  ('PRD-008', 'Selada Romaine', 'Sayuran', 'Bungkus', 10000, 10, NULL, TRUE),
  ('PRD-009', 'Dayam', 'Sayuran', 'Bungkus', 10000, 10, NULL, TRUE),
  ('PRD-010', 'Bawang Merah', 'Sayuran', 'Bungkus', 15000, 10, NULL, TRUE),
  ('PRD-011', 'Rimpang', 'Olahan', 'Botol', 12500, 10, NULL, TRUE),
  ('PRD-012', 'Lele', 'Perikanan', 'Kg', 27500, 10, NULL, TRUE),
  ('PRD-013', 'Kangkung', 'Sayuran', 'Bungkus', 10000, 10, NULL, TRUE)
ON CONFLICT (kode_produk) DO NOTHING;
