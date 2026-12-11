-- Seed 33 Item Sampah Bank Sampah Bumi Hade (PostgreSQL / Supabase)
INSERT INTO bs_kategori_sampah (kode, nama_item, kategori_utama, satuan, harga_warga, harga_pengepul, panduan_pilah, status_aktif)
VALUES
  -- Plastik (19)
  ('P5', 'PP Gelas (Potong Bibir)', 'Plastik', 'kg', 3500, 4800, 'Bersih, kering, bibir gelas dipotong, tanpa sedotan/tutup.', TRUE),
  ('P7', 'Ember Warna (Selain Hitam & Abu)', 'Plastik', 'kg', 2500, 3500, 'Selain warna hitam dan abu-abu, bebas gagang besi.', TRUE),
  ('P7-TUTUP', 'Tutup Botol (Selain Hitam)', 'Plastik', 'kg', 3000, 4200, 'Tutup botol plastik warna selain hitam, bersih.', TRUE),
  ('P8', 'Ember Hitam (Hitam & Abu-Abu)', 'Plastik', 'kg', 1800, 2600, 'Ember atau wadah plastik warna hitam dan abu-abu.', TRUE),
  ('P9', 'Gelas Minuman (Berwarna/Berlabel & Bibir P5)', 'Plastik', 'kg', 2000, 3000, 'Gelas minuman berwarna/sablon serta potongan bibir P5.', TRUE),
  ('P12', 'Botol PET Bening (Tanpa Tutup)', 'Plastik', 'kg', 4000, 5500, 'Botol bening transparan, lepas tutup dan label, remukkan.', TRUE),
  ('P14', 'Botol PET Warna (Hijau & Biru, Tanpa Tutup)', 'Plastik', 'kg', 2800, 4000, 'Botol PET hijau/biru tanpa tutup.', TRUE),
  ('P17', 'Keresek & HD Lembaran (Bersih Kering)', 'Plastik', 'kg', 1000, 1600, 'Kantong keresek bersih dan kering, tidak berminyak.', TRUE),
  ('P20', 'Kerasan (Mainan, Helm, Botol Yakult Tanpa Tutup)', 'Plastik', 'kg', 1500, 2300, 'Plastik keras non-PVC tanpa komponen logam.', TRUE),
  ('P21', 'Plastik Keras Bening / Kristal', 'Plastik', 'kg', 2200, 3200, 'Wadah mika tebal, toples keras bening.', TRUE),
  ('P22', 'Styrofoam Tebal', 'Plastik', 'kg', 1000, 1800, 'Styrofoam pelindung elektronik tebal, bersih dan kering.', TRUE),
  ('P29', 'Tutup Galon', 'Plastik', 'kg', 3200, 4500, 'Tutup galon LDPE bersih.', TRUE),
  ('P31', 'Galon Utuh (Selain Le Minerale)', 'Plastik', 'kg', 4500, 6000, 'Galon PC utuh selain merek Le Minerale.', TRUE),
  ('LE-MINERALE', 'Galon Le Minerale (Utuh)', 'Plastik', 'kg', 3500, 5000, 'Galon PET Le Minerale dalam kondisi utuh.', TRUE),
  ('P37', 'Plastik Bening PE/PP/OPP Polos', 'Plastik', 'kg', 1800, 2700, 'Plastik kemasan bening polos, bersih dan kering.', TRUE),
  ('BW-BENING', 'Bubble Wrap Bening', 'Plastik', 'kg', 1500, 2400, 'Bubble wrap warna bening, bebas lakban berlebih.', TRUE),
  ('BW-WARNA', 'Bubble Wrap Warna', 'Plastik', 'kg', 1000, 1800, 'Bubble wrap hitam/pink/warna lainnya.', TRUE),
  ('P38', 'Plastik Minuman Campur', 'Plastik', 'kg', 800, 1400, 'Kemasan sachet/pouch minuman bersih kering.', TRUE),
  ('P39', 'Sampah Campuran Belum Terpilah', 'Plastik', 'kg', 500, 1000, 'Anorganik campuran yang belum dipilah detail (non-organik).', TRUE),

  -- Kertas (8)
  ('K1', 'Arsip (HVS, Buku Tanpa Cover)', 'Kertas', 'kg', 2500, 3500, 'Kertas HVS putih, buku tulis tanpa sampul tebal.', TRUE),
  ('K2', 'Tetrapack', 'Kertas', 'kg', 1200, 1900, 'Kemasan susu/minuman UHT, bilas dan pipihkan.', TRUE),
  ('K3', 'Kertas Buram', 'Kertas', 'kg', 1600, 2400, 'Kertas buram/LKS kering.', TRUE),
  ('K4', 'Koran Bekas', 'Kertas', 'kg', 2200, 3200, 'Koran bekas utuh/terlipat rapi, tidak basah.', TRUE),
  ('K5', 'Majalah, Duplek, Karton & Cover Buku', 'Kertas', 'kg', 1300, 2000, 'Kertas duplek kemasan makanan/obat, majalah, cover buku.', TRUE),
  ('K6', 'Dus Tebal / Kardus Cokelat', 'Kertas', 'kg', 2000, 2900, 'Kardus cokelat kering, dilipat rata.', TRUE),
  ('K7', 'Kertas & Karton Campur', 'Kertas', 'kg', 1100, 1700, 'Campuran kertas dan karton kering.', TRUE),
  ('K9', 'Duplek Telur / Egg Tray Utuh', 'Kertas', 'kg', 1000, 1600, 'Wadah telur kertas kondisi utuh dan kering.', TRUE),

  -- Logam (3)
  ('S1', 'Seng', 'Logam', 'kg', 2500, 3500, 'Kaleng seng/biskuit/cat bersih.', TRUE),
  ('BS2', 'Besi', 'Logam', 'kg', 4000, 5500, 'Besi tua, paku, rangka logam.', TRUE),
  ('A3', 'Aluminium', 'Logam', 'kg', 12000, 15500, 'Kaleng minuman aluminium, panci aluminium.', TRUE),

  -- Kaca (1)
  ('B8', 'Botol Kaca / Beling', 'Kaca', 'kg', 700, 1200, 'Botol kaca sirup/kecap utuh atau beling aman terkemas.', TRUE),

  -- Lain-lain (2)
  ('JELANTAH', 'Minyak Jelantah', 'Lain-lain', 'liter', 5500, 7500, 'Minyak goreng bekas disaring, masukkan ke botol/jerigen tertutup.', TRUE),
  ('B3-ELEKTRONIK', 'Baterai, Kabel, Lampu (Donasi B3)', 'Lain-lain', 'kg', 0, 0, 'Limbah B3 rumah tangga (Donasi Rp 0 untuk pengelolaan aman).', TRUE)
ON CONFLICT (kode) DO NOTHING;
