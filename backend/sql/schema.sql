-- ============================================================================
-- SISTEM MANAJEMEN BUMI HADE - MYSQL SCHEMA
-- Terpadu: RBAC & Warga, Kas & Keuangan, POS Buruan Hade, Bank Sampah
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- [1] Akun login pengguna & pengaturan hak akses (RBAC) per modul (ADMIN, PENDAMPING_ADMIN, WARGA)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  username VARCHAR(60) NOT NULL UNIQUE,
  email VARCHAR(120) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  no_hp VARCHAR(30),
  role ENUM('ADMIN', 'PENDAMPING_ADMIN', 'WARGA') NOT NULL DEFAULT 'WARGA',
  warga_id INT NULL,
  izin_modul JSON NOT NULL,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- [2] Data induk warga anggota Bumi Hade beserta saldo tabungan bank sampah terkini
CREATE TABLE IF NOT EXISTS warga (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_warga VARCHAR(30) NOT NULL UNIQUE,
  nama_warga VARCHAR(120) NOT NULL,
  alamat_blok VARCHAR(150),
  no_hp VARCHAR(30),
  saldo_bank_sampah DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- [3] Buku kontak relasi (warga, pembeli luar, supplier, pengepul) untuk transaksi kas, POS, pesanan & hutang/piutang
CREATE TABLE IF NOT EXISTS kontak (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tipe_kontak ENUM('WARGA', 'PEMBELI_LUAR', 'SUPPLIER', 'PENGEPUL_SAMPAH', 'LAINNYA') NOT NULL,
  warga_id INT NULL,
  nama VARCHAR(120) NOT NULL,
  no_hp VARCHAR(30),
  alamat TEXT,
  catatan TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (warga_id) REFERENCES warga(id) ON DELETE SET NULL
);

-- [4] Daftar dompet/rekening kas (Tunai, Bank, E-Wallet/QRIS) dan saldo masing-masing
CREATE TABLE IF NOT EXISTS kas_akun (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_akun VARCHAR(120) NOT NULL,
  jenis ENUM('TUNAI', 'BANK', 'EWALLET') NOT NULL,
  unit_usaha ENUM('MART', 'BANK_SAMPAH') NOT NULL DEFAULT 'MART',
  nomor_rekening VARCHAR(80),
  saldo_saat_ini DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- [5] Buku besar seluruh arus kas (MASUK, KELUAR, TRANSFER) baik input manual maupun otomatis dari modul lain
CREATE TABLE IF NOT EXISTS kas_transaksi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_transaksi VARCHAR(40) NOT NULL UNIQUE,
  tanggal DATE NOT NULL,
  jenis ENUM('MASUK', 'KELUAR', 'TRANSFER') NOT NULL,
  akun_id INT NOT NULL,
  akun_tujuan_id INT NULL,
  kategori_kas VARCHAR(100) NOT NULL,
  unit_usaha ENUM('MART', 'BANK_SAMPAH') NOT NULL DEFAULT 'MART',
  sumber_modul ENUM('MANUAL', 'PESANAN', 'POS_PANEN', 'BANK_SAMPAH', 'HUTANG_PIUTANG', 'TAGIHAN_RUTIN') NOT NULL DEFAULT 'MANUAL',
  referensi_id INT NULL,
  nominal DECIMAL(15, 2) NOT NULL,
  keterangan TEXT,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (akun_id) REFERENCES kas_akun(id) ON DELETE RESTRICT,
  FOREIGN KEY (akun_tujuan_id) REFERENCES kas_akun(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- [6] Header pencatatan pesanan/pre-order produk, termasuk status pembayaran (DP/Lunas) & status pengambilan
CREATE TABLE IF NOT EXISTS kas_pesanan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_pesanan VARCHAR(40) NOT NULL UNIQUE,
  tanggal_pesan DATE NOT NULL,
  tanggal_ambil_kirim DATE NULL,
  kontak_id INT NULL,
  nama_pemesan VARCHAR(120) NOT NULL,
  no_hp_pemesan VARCHAR(30),
  total_nominal DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  status_bayar ENUM('BELUM_BAYAR', 'DP_SEBAGIAN', 'SUDAH_BAYAR') NOT NULL DEFAULT 'BELUM_BAYAR',
  nominal_dibayar DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  sisa_tagihan DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  akun_kas_id INT NULL,
  status_pesanan ENUM('DIPESAN', 'SELESAI_DIAMBIL', 'DIBATALKAN') NOT NULL DEFAULT 'DIPESAN',
  catatan TEXT,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (kontak_id) REFERENCES kontak(id) ON DELETE SET NULL,
  FOREIGN KEY (akun_kas_id) REFERENCES kas_akun(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- [7] Rincian item barang (qty, satuan, harga, subtotal) untuk setiap pesanan di kas_pesanan
CREATE TABLE IF NOT EXISTS kas_pesanan_detail (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pesanan_id INT NOT NULL,
  produk_id INT NULL,
  nama_item VARCHAR(150) NOT NULL,
  qty DECIMAL(12, 2) NOT NULL,
  satuan VARCHAR(30) NOT NULL,
  harga_satuan DECIMAL(15, 2) NOT NULL,
  subtotal DECIMAL(15, 2) NOT NULL,
  FOREIGN KEY (pesanan_id) REFERENCES kas_pesanan(id) ON DELETE CASCADE
);

-- [8] Catatan hutang (kewajiban bayar) & piutang/kasbon (tagihan) dari input manual, pesanan, atau POS kasbon
CREATE TABLE IF NOT EXISTS kas_hutang_piutang (
  id INT AUTO_INCREMENT PRIMARY KEY,
  jenis ENUM('HUTANG', 'PIUTANG') NOT NULL,
  kontak_id INT NOT NULL,
  tanggal DATE NOT NULL,
  jatuh_tempo DATE NULL,
  total_nominal DECIMAL(15, 2) NOT NULL,
  sisa_nominal DECIMAL(15, 2) NOT NULL,
  status ENUM('BELUM_LUNAS', 'CICILAN', 'LUNAS') NOT NULL DEFAULT 'BELUM_LUNAS',
  keterangan TEXT,
  sumber_modul VARCHAR(30) NOT NULL DEFAULT 'MANUAL',
  referensi_id INT NULL,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (kontak_id) REFERENCES kontak(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- [9] Riwayat pembayaran/cicilan untuk mengurangi sisa nominal pada tabel kas_hutang_piutang
CREATE TABLE IF NOT EXISTS kas_cicilan_hp (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hutang_piutang_id INT NOT NULL,
  tanggal DATE NOT NULL,
  nominal DECIMAL(15, 2) NOT NULL,
  akun_id INT NOT NULL,
  keterangan TEXT,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hutang_piutang_id) REFERENCES kas_hutang_piutang(id) ON DELETE CASCADE,
  FOREIGN KEY (akun_id) REFERENCES kas_akun(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- [10] Target batas anggaran pengeluaran per bulan (YYYY-MM) dan kategori kas
CREATE TABLE IF NOT EXISTS kas_anggaran (
  id INT AUTO_INCREMENT PRIMARY KEY,
  periode_bulan VARCHAR(7) NOT NULL,
  kategori_kas VARCHAR(100) NOT NULL,
  batas_anggaran DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_anggaran (periode_bulan, kategori_kas)
);

-- [11] Daftar tagihan rutin bulanan (listrik, air, iuran, dll.) beserta tanggal jatuh tempo & status bayar
CREATE TABLE IF NOT EXISTS kas_tagihan_rutin (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_tagihan VARCHAR(120) NOT NULL,
  kategori_kas VARCHAR(100) NOT NULL,
  nominal_estimasi DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  tanggal_jatuh_tempo INT NOT NULL,
  status_bulan_ini ENUM('BELUM_BAYAR', 'SUDAH_BAYAR') NOT NULL DEFAULT 'BELUM_BAYAR',
  periode_terakhir_dibayar VARCHAR(7) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- [12] Master katalog produk hasil panen/olahan Buruan Hade untuk dijual di kasir POS (harga & stok)
CREATE TABLE IF NOT EXISTS pos_produk (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_produk VARCHAR(30) NOT NULL UNIQUE,
  nama_produk VARCHAR(120) NOT NULL,
  kategori ENUM('Sayuran', 'Buah', 'Perikanan', 'Olahan') NOT NULL,
  satuan VARCHAR(30) NOT NULL,
  harga_jual INT NOT NULL,
  stok DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  gambar_url TEXT NULL,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- [13] Header struk penjualan kasir POS (pembeli, total, diskon, metode bayar & akun kas tujuan)
CREATE TABLE IF NOT EXISTS pos_penjualan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_struk VARCHAR(40) NOT NULL UNIQUE,
  tanggal DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  nama_pembeli VARCHAR(120) NOT NULL DEFAULT 'Pembeli Umum',
  kontak_id INT NULL,
  total_belanja DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  diskon DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  grand_total DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  metode_bayar ENUM('TUNAI', 'TRANSFER', 'QRIS', 'KASBON_BELUM_BAYAR') NOT NULL,
  akun_kas_id INT NULL,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (kontak_id) REFERENCES kontak(id) ON DELETE SET NULL,
  FOREIGN KEY (akun_kas_id) REFERENCES kas_akun(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- [14] Rincian produk per struk POS (menyimpan snapshot nama, satuan & harga saat transaksi terjadi)
CREATE TABLE IF NOT EXISTS pos_penjualan_detail (
  id INT AUTO_INCREMENT PRIMARY KEY,
  penjualan_id INT NOT NULL,
  produk_id INT NOT NULL,
  nama_produk_snapshot VARCHAR(120) NOT NULL,
  satuan_snapshot VARCHAR(30) NOT NULL,
  qty DECIMAL(12, 2) NOT NULL,
  harga_snapshot INT NOT NULL,
  subtotal DECIMAL(15, 2) NOT NULL,
  FOREIGN KEY (penjualan_id) REFERENCES pos_penjualan(id) ON DELETE CASCADE,
  FOREIGN KEY (produk_id) REFERENCES pos_produk(id) ON DELETE RESTRICT
);

-- [15] Master kategori/jenis sampah Bank Sampah beserta harga warga, harga pengepul & panduan pilah
CREATE TABLE IF NOT EXISTS bs_kategori_sampah (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(30) NOT NULL UNIQUE,
  nama_item VARCHAR(150) NOT NULL,
  kategori_utama ENUM('Plastik', 'Kertas', 'Logam', 'Kaca', 'Lain-lain') NOT NULL,
  satuan ENUM('kg', 'liter') NOT NULL,
  harga_warga INT NOT NULL DEFAULT 0,
  harga_pengepul INT NOT NULL DEFAULT 0,
  panduan_pilah TEXT,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- [16] Header nota setoran sampah dari warga ke Bank Sampah (total berat & total nilai rupiah untuk warga)
CREATE TABLE IF NOT EXISTS bs_setoran (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_nota VARCHAR(40) NOT NULL UNIQUE,
  warga_id INT NOT NULL,
  tanggal DATE NOT NULL,
  total_berat DECIMAL(12, 3) NOT NULL DEFAULT 0.000,
  total_nominal_warga DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  catatan TEXT,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warga_id) REFERENCES warga(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- [17] Rincian item sampah per nota setoran (menyimpan snapshot kode, nama, berat & harga saat setor)
CREATE TABLE IF NOT EXISTS bs_setoran_detail (
  id INT AUTO_INCREMENT PRIMARY KEY,
  setoran_id INT NOT NULL,
  kategori_id INT NOT NULL,
  kode_snapshot VARCHAR(30) NOT NULL,
  nama_item_snapshot VARCHAR(150) NOT NULL,
  satuan_snapshot VARCHAR(20) NOT NULL,
  berat_qty DECIMAL(12, 3) NOT NULL,
  harga_warga_snapshot INT NOT NULL,
  harga_pengepul_snapshot INT NOT NULL,
  subtotal_warga DECIMAL(15, 2) NOT NULL,
  FOREIGN KEY (setoran_id) REFERENCES bs_setoran(id) ON DELETE CASCADE,
  FOREIGN KEY (kategori_id) REFERENCES bs_kategori_sampah(id) ON DELETE RESTRICT
);

-- [18] Pencatatan penarikan/pencairan saldo tabungan bank sampah oleh warga (Tunai, Transfer, Tahunan)
CREATE TABLE IF NOT EXISTS bs_penarikan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_penarikan VARCHAR(40) NOT NULL UNIQUE,
  warga_id INT NOT NULL,
  tanggal DATE NOT NULL,
  metode ENUM('Tunai', 'Transfer', 'Pencairan Tahunan') NOT NULL,
  nominal_tarik DECIMAL(15, 2) NOT NULL,
  akun_kas_id INT NOT NULL,
  keterangan TEXT,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warga_id) REFERENCES warga(id) ON DELETE RESTRICT,
  FOREIGN KEY (akun_kas_id) REFERENCES kas_akun(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- [19] Buku mutasi/log keluar-masuk (KREDIT/DEBIT) saldo bank sampah per warga untuk riwayat audit
CREATE TABLE IF NOT EXISTS bs_mutasi_saldo (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warga_id INT NOT NULL,
  jenis ENUM('KREDIT', 'DEBIT') NOT NULL,
  nominal DECIMAL(15, 2) NOT NULL,
  saldo_sebelum DECIMAL(15, 2) NOT NULL,
  saldo_sesudah DECIMAL(15, 2) NOT NULL,
  referensi_tipe VARCHAR(30) NOT NULL,
  referensi_id INT NULL,
  keterangan TEXT,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warga_id) REFERENCES warga(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- [20] Pencatatan penjualan sampah terkumpul dari Bank Sampah ke pengepul (menambah saldo akun kas)
CREATE TABLE IF NOT EXISTS bs_jual_pengepul (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_transaksi VARCHAR(40) NOT NULL UNIQUE,
  tanggal DATE NOT NULL,
  kontak_id INT NULL,
  nama_pengepul VARCHAR(120) NOT NULL,
  total_berat DECIMAL(12, 3) NOT NULL DEFAULT 0.000,
  total_nominal DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  akun_kas_id INT NOT NULL,
  rincian_item JSON NULL,
  keterangan TEXT,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (kontak_id) REFERENCES kontak(id) ON DELETE SET NULL,
  FOREIGN KEY (akun_kas_id) REFERENCES kas_akun(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

SET FOREIGN_KEY_CHECKS = 1;
