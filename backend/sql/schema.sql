-- ============================================================================
-- Digi Karya UMKM Finance (Non-POS) — Skema MySQL Lengkap (Bahasa Indonesia)
-- Multi-Tenancy dijaga melalui Foreign Key id_toko & Index di setiap tabel
-- ============================================================================

CREATE DATABASE IF NOT EXISTS digi_karya_finance
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE digi_karya_finance;

-- 1. Toko (Akar Tenant UMKM)
CREATE TABLE IF NOT EXISTS toko (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(150) NOT NULL,
  url_logo VARCHAR(500) NULL,
  alamat TEXT NULL,
  telepon VARCHAR(40) NULL,
  mata_uang VARCHAR(10) NOT NULL DEFAULT 'IDR',
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Pengguna (Kontrol Akses Peran: owner vs staff)
CREATE TABLE IF NOT EXISTS pengguna (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  kata_sandi_hash VARCHAR(255) NOT NULL,
  peran ENUM('owner', 'staff') NOT NULL DEFAULT 'owner',
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  kode_reset VARCHAR(10) NULL,
  kedaluwarsa_reset DATETIME NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pengguna_email (email),
  INDEX idx_pengguna_id_toko (id_toko),
  CONSTRAINT fk_pengguna_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Multi-Dompet / Akun Kas (Dompet)
CREATE TABLE IF NOT EXISTS dompet (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  nama VARCHAR(100) NOT NULL,
  tipe ENUM('cash', 'bank', 'ewallet') NOT NULL DEFAULT 'cash',
  saldo DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_dompet_id_toko (id_toko),
  CONSTRAINT fk_dompet_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Master Kategori Kas Masuk & Keluar (Kategori)
CREATE TABLE IF NOT EXISTS kategori (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  nama VARCHAR(100) NOT NULL,
  tipe ENUM('in', 'out') NOT NULL,
  bawaan TINYINT(1) NOT NULL DEFAULT 0,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_kategori_id_toko (id_toko),
  CONSTRAINT fk_kategori_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Transaksi Kas Masuk, Kas Keluar, & Transfer Antar Dompet
CREATE TABLE IF NOT EXISTS transaksi (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  id_dompet BIGINT UNSIGNED NOT NULL,
  id_dompet_tujuan BIGINT UNSIGNED NULL,
  id_kategori BIGINT UNSIGNED NULL,
  id_pengguna BIGINT UNSIGNED NOT NULL,
  tipe ENUM('in', 'out', 'transfer') NOT NULL,
  nominal DECIMAL(15, 2) NOT NULL,
  keterangan VARCHAR(255) NULL,
  url_nota VARCHAR(500) NULL,
  tanggal_transaksi DATE NOT NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_transaksi_id_toko (id_toko),
  INDEX idx_transaksi_toko_tanggal (id_toko, tanggal_transaksi),
  INDEX idx_transaksi_id_dompet (id_dompet),
  INDEX idx_transaksi_id_kategori (id_kategori),
  CONSTRAINT fk_transaksi_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE,
  CONSTRAINT fk_transaksi_dompet
    FOREIGN KEY (id_dompet) REFERENCES dompet(id) ON DELETE RESTRICT,
  CONSTRAINT fk_transaksi_dompet_tujuan
    FOREIGN KEY (id_dompet_tujuan) REFERENCES dompet(id) ON DELETE SET NULL,
  CONSTRAINT fk_transaksi_kategori
    FOREIGN KEY (id_kategori) REFERENCES kategori(id) ON DELETE SET NULL,
  CONSTRAINT fk_transaksi_pengguna
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 6. Hutang & Piutang / Kasbon
CREATE TABLE IF NOT EXISTS hutang_piutang (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  tipe ENUM('receivable', 'payable') NOT NULL,
  nama_kontak VARCHAR(120) NOT NULL,
  telepon_kontak VARCHAR(40) NULL,
  total_nominal DECIMAL(15, 2) NOT NULL,
  sisa_nominal DECIMAL(15, 2) NOT NULL,
  jatuh_tempo DATE NULL,
  status ENUM('unpaid', 'partial', 'paid') NOT NULL DEFAULT 'unpaid',
  keterangan VARCHAR(255) NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_hutang_piutang_id_toko (id_toko),
  INDEX idx_hutang_piutang_toko_status (id_toko, status),
  CONSTRAINT fk_hutang_piutang_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Riwayat Cicilan / Pembayaran Hutang & Piutang
CREATE TABLE IF NOT EXISTS pembayaran_hutang (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  id_hutang BIGINT UNSIGNED NOT NULL,
  id_dompet BIGINT UNSIGNED NOT NULL,
  nominal DECIMAL(15, 2) NOT NULL,
  tanggal_bayar DATE NOT NULL,
  catatan VARCHAR(255) NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_pembayaran_hutang_id_toko (id_toko),
  INDEX idx_pembayaran_hutang_id_hutang (id_hutang),
  CONSTRAINT fk_pembayaran_hutang_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE,
  CONSTRAINT fk_pembayaran_hutang_hutang
    FOREIGN KEY (id_hutang) REFERENCES hutang_piutang(id) ON DELETE CASCADE,
  CONSTRAINT fk_pembayaran_hutang_dompet
    FOREIGN KEY (id_dompet) REFERENCES dompet(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 8. Anggaran Bulanan per Kategori Pengeluaran
CREATE TABLE IF NOT EXISTS anggaran (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  id_kategori BIGINT UNSIGNED NOT NULL,
  batas_nominal DECIMAL(15, 2) NOT NULL,
  bulan TINYINT UNSIGNED NOT NULL,
  tahun SMALLINT UNSIGNED NOT NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_anggaran_toko_kat_periode (id_toko, id_kategori, bulan, tahun),
  INDEX idx_anggaran_id_toko (id_toko),
  CONSTRAINT fk_anggaran_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE,
  CONSTRAINT fk_anggaran_kategori
    FOREIGN KEY (id_kategori) REFERENCES kategori(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Tagihan Rutin Bulanan
CREATE TABLE IF NOT EXISTS tagihan_rutin (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  judul VARCHAR(150) NOT NULL,
  nominal DECIMAL(15, 2) NOT NULL,
  tanggal_jatuh_tempo TINYINT UNSIGNED NOT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tagihan_rutin_id_toko (id_toko),
  CONSTRAINT fk_tagihan_rutin_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Kontak (Pelanggan & Supplier Terpusat)
CREATE TABLE IF NOT EXISTS kontak (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  nama VARCHAR(120) NOT NULL,
  tipe ENUM('customer', 'supplier', 'both') NOT NULL DEFAULT 'customer',
  telepon VARCHAR(40) NULL,
  email VARCHAR(160) NULL,
  alamat TEXT NULL,
  catatan VARCHAR(255) NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_kontak_id_toko (id_toko),
  CONSTRAINT fk_kontak_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. Log Audit Aktivitas Penting
CREATE TABLE IF NOT EXISTS log_audit (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  id_pengguna BIGINT UNSIGNED NOT NULL,
  aksi VARCHAR(80) NOT NULL,
  tipe_entitas VARCHAR(60) NOT NULL,
  id_entitas BIGINT UNSIGNED NULL,
  detail JSON NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_log_audit_id_toko (id_toko),
  INDEX idx_log_audit_dibuat_pada (id_toko, dibuat_pada),
  CONSTRAINT fk_log_audit_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE,
  CONSTRAINT fk_log_audit_pengguna
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 12. Keuangan Pribadi (Terpisah dari Kas Usaha, opsional terhubung via Prive/Setor Modal)
CREATE TABLE IF NOT EXISTS keuangan_pribadi (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_toko BIGINT UNSIGNED NOT NULL,
  id_pengguna BIGINT UNSIGNED NOT NULL,
  id_transaksi_terkait BIGINT UNSIGNED NULL,
  tipe ENUM('in', 'out') NOT NULL,
  kategori VARCHAR(100) NOT NULL,
  sumber_dana VARCHAR(100) NOT NULL DEFAULT 'Dompet Pribadi',
  nominal DECIMAL(15, 2) NOT NULL,
  keterangan VARCHAR(255) NULL,
  tanggal_transaksi DATE NOT NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_keuangan_pribadi_user (id_toko, id_pengguna),
  INDEX idx_keuangan_pribadi_tanggal (id_toko, id_pengguna, tanggal_transaksi),
  CONSTRAINT fk_keuangan_pribadi_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id) ON DELETE CASCADE,
  CONSTRAINT fk_keuangan_pribadi_pengguna
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id) ON DELETE CASCADE
) ENGINE=InnoDB;
