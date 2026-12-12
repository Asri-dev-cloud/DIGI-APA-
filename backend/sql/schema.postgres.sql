-- ============================================================================
-- SISTEM MANAJEMEN BUMI HADE - POSTGRESQL / SUPABASE SCHEMA
-- Terpadu: RBAC & Warga, Kas & Keuangan, POS Buruan Hade, Bank Sampah
-- ============================================================================

-- 1. MANAJEMEN PENGGUNA, WARGA & HAK AKSES (RBAC)

-- [1] Akun login pengguna & pengaturan hak akses (RBAC) per modul (ADMIN, PENDAMPING_ADMIN, WARGA)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  username VARCHAR(60) NOT NULL UNIQUE,
  email VARCHAR(120) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  no_hp VARCHAR(30),
  role VARCHAR(30) NOT NULL DEFAULT 'WARGA' CHECK (role IN ('ADMIN', 'PENDAMPING_ADMIN', 'WARGA')),
  warga_id INTEGER,
  izin_modul JSONB NOT NULL DEFAULT '[]'::jsonb,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [2] Data induk warga anggota Bumi Hade beserta saldo tabungan bank sampah terkini
CREATE TABLE IF NOT EXISTS warga (
  id SERIAL PRIMARY KEY,
  kode_warga VARCHAR(30) NOT NULL UNIQUE,
  nama_warga VARCHAR(120) NOT NULL,
  alamat_blok VARCHAR(150),
  no_hp VARCHAR(30),
  saldo_bank_sampah NUMERIC(15, 2) NOT NULL DEFAULT 0,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [3] Buku kontak relasi (warga, pembeli luar, supplier, pengepul) untuk transaksi kas, POS, pesanan & hutang/piutang
CREATE TABLE IF NOT EXISTS kontak (
  id SERIAL PRIMARY KEY,
  tipe_kontak VARCHAR(30) NOT NULL CHECK (tipe_kontak IN ('WARGA', 'PEMBELI_LUAR', 'SUPPLIER', 'PENGEPUL_SAMPAH', 'LAINNYA')),
  warga_id INTEGER REFERENCES warga(id) ON DELETE SET NULL,
  nama VARCHAR(120) NOT NULL,
  no_hp VARCHAR(30),
  alamat TEXT,
  catatan TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. MODUL KAS & KEUANGAN (PREFIX: kas_)

-- [4] Daftar dompet/rekening kas (Tunai, Bank, E-Wallet/QRIS) dan saldo masing-masing
CREATE TABLE IF NOT EXISTS kas_akun (
  id SERIAL PRIMARY KEY,
  nama_akun VARCHAR(120) NOT NULL,
  jenis VARCHAR(20) NOT NULL CHECK (jenis IN ('TUNAI', 'BANK', 'EWALLET')),
  unit_usaha VARCHAR(30) NOT NULL DEFAULT 'MART' CHECK (unit_usaha IN ('MART', 'BANK_SAMPAH')),
  nomor_rekening VARCHAR(80),
  saldo_saat_ini NUMERIC(15, 2) NOT NULL DEFAULT 0,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [5] Buku besar seluruh arus kas (MASUK, KELUAR, TRANSFER) baik input manual maupun otomatis dari modul lain
CREATE TABLE IF NOT EXISTS kas_transaksi (
  id SERIAL PRIMARY KEY,
  no_transaksi VARCHAR(40) NOT NULL UNIQUE,
  tanggal DATE NOT NULL,
  jenis VARCHAR(20) NOT NULL CHECK (jenis IN ('MASUK', 'KELUAR', 'TRANSFER')),
  akun_id INTEGER NOT NULL REFERENCES kas_akun(id) ON DELETE RESTRICT,
  akun_tujuan_id INTEGER REFERENCES kas_akun(id) ON DELETE RESTRICT,
  kategori_kas VARCHAR(100) NOT NULL,
  unit_usaha VARCHAR(30) NOT NULL DEFAULT 'MART' CHECK (unit_usaha IN ('MART', 'BANK_SAMPAH')),
  sumber_modul VARCHAR(30) NOT NULL DEFAULT 'MANUAL' CHECK (sumber_modul IN ('MANUAL', 'PESANAN', 'POS_PANEN', 'BANK_SAMPAH', 'HUTANG_PIUTANG', 'TAGIHAN_RUTIN')),
  referensi_id INTEGER,
  nominal NUMERIC(15, 2) NOT NULL CHECK (nominal > 0),
  keterangan TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [6] Header pencatatan pesanan/pre-order produk, termasuk status pembayaran (DP/Lunas) & status pengambilan
CREATE TABLE IF NOT EXISTS kas_pesanan (
  id SERIAL PRIMARY KEY,
  no_pesanan VARCHAR(40) NOT NULL UNIQUE,
  tanggal_pesan DATE NOT NULL,
  tanggal_ambil_kirim DATE,
  kontak_id INTEGER REFERENCES kontak(id) ON DELETE SET NULL,
  nama_pemesan VARCHAR(120) NOT NULL,
  no_hp_pemesan VARCHAR(30),
  total_nominal NUMERIC(15, 2) NOT NULL DEFAULT 0,
  status_bayar VARCHAR(20) NOT NULL DEFAULT 'BELUM_BAYAR' CHECK (status_bayar IN ('BELUM_BAYAR', 'DP_SEBAGIAN', 'SUDAH_BAYAR')),
  nominal_dibayar NUMERIC(15, 2) NOT NULL DEFAULT 0,
  sisa_tagihan NUMERIC(15, 2) NOT NULL DEFAULT 0,
  akun_kas_id INTEGER REFERENCES kas_akun(id) ON DELETE SET NULL,
  status_pesanan VARCHAR(30) NOT NULL DEFAULT 'DIPESAN' CHECK (status_pesanan IN ('DIPESAN', 'SELESAI_DIAMBIL', 'DIBATALKAN')),
  catatan TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [7] Rincian item barang (qty, satuan, harga, subtotal) untuk setiap pesanan di kas_pesanan
CREATE TABLE IF NOT EXISTS kas_pesanan_detail (
  id SERIAL PRIMARY KEY,
  pesanan_id INTEGER NOT NULL REFERENCES kas_pesanan(id) ON DELETE CASCADE,
  produk_id INTEGER,
  nama_item VARCHAR(150) NOT NULL,
  qty NUMERIC(12, 2) NOT NULL,
  satuan VARCHAR(30) NOT NULL,
  harga_satuan NUMERIC(15, 2) NOT NULL,
  subtotal NUMERIC(15, 2) NOT NULL
);

-- [8] Catatan hutang (kewajiban bayar) & piutang/kasbon (tagihan) dari input manual, pesanan, atau POS kasbon
CREATE TABLE IF NOT EXISTS kas_hutang_piutang (
  id SERIAL PRIMARY KEY,
  jenis VARCHAR(20) NOT NULL CHECK (jenis IN ('HUTANG', 'PIUTANG')),
  kontak_id INTEGER NOT NULL REFERENCES kontak(id) ON DELETE RESTRICT,
  tanggal DATE NOT NULL,
  jatuh_tempo DATE,
  total_nominal NUMERIC(15, 2) NOT NULL,
  sisa_nominal NUMERIC(15, 2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'BELUM_LUNAS' CHECK (status IN ('BELUM_LUNAS', 'CICILAN', 'LUNAS')),
  keterangan TEXT,
  sumber_modul VARCHAR(30) NOT NULL DEFAULT 'MANUAL',
  referensi_id INTEGER,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [9] Riwayat pembayaran/cicilan untuk mengurangi sisa nominal pada tabel kas_hutang_piutang
CREATE TABLE IF NOT EXISTS kas_cicilan_hp (
  id SERIAL PRIMARY KEY,
  hutang_piutang_id INTEGER NOT NULL REFERENCES kas_hutang_piutang(id) ON DELETE CASCADE,
  tanggal DATE NOT NULL,
  nominal NUMERIC(15, 2) NOT NULL CHECK (nominal > 0),
  akun_id INTEGER NOT NULL REFERENCES kas_akun(id) ON DELETE RESTRICT,
  keterangan TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [10] Target batas anggaran pengeluaran per bulan (YYYY-MM) dan kategori kas
CREATE TABLE IF NOT EXISTS kas_anggaran (
  id SERIAL PRIMARY KEY,
  periode_bulan VARCHAR(7) NOT NULL,
  kategori_kas VARCHAR(100) NOT NULL,
  batas_anggaran NUMERIC(15, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (periode_bulan, kategori_kas)
);

-- [11] Daftar tagihan rutin bulanan (listrik, air, iuran, dll.) beserta tanggal jatuh tempo & status bayar
CREATE TABLE IF NOT EXISTS kas_tagihan_rutin (
  id SERIAL PRIMARY KEY,
  nama_tagihan VARCHAR(120) NOT NULL,
  kategori_kas VARCHAR(100) NOT NULL,
  nominal_estimasi NUMERIC(15, 2) NOT NULL DEFAULT 0,
  tanggal_jatuh_tempo INTEGER NOT NULL CHECK (tanggal_jatuh_tempo BETWEEN 1 AND 31),
  status_bulan_ini VARCHAR(20) NOT NULL DEFAULT 'BELUM_BAYAR' CHECK (status_bulan_ini IN ('BELUM_BAYAR', 'SUDAH_BAYAR')),
  periode_terakhir_dibayar VARCHAR(7),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. MODUL POINT OF SALE (POS) BURUAN HADE (PREFIX: pos_)

-- [12] Master katalog produk hasil panen/olahan Buruan Hade untuk dijual di kasir POS (harga & stok)
CREATE TABLE IF NOT EXISTS pos_produk (
  id SERIAL PRIMARY KEY,
  kode_produk VARCHAR(30) NOT NULL UNIQUE,
  nama_produk VARCHAR(120) NOT NULL,
  kategori VARCHAR(40) NOT NULL CHECK (kategori IN ('Sayuran', 'Buah', 'Perikanan', 'Olahan')),
  satuan VARCHAR(30) NOT NULL,
  harga_jual INTEGER NOT NULL CHECK (harga_jual >= 0),
  stok NUMERIC(12, 2) NOT NULL DEFAULT 0,
  gambar_url TEXT NULL,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [13] Header struk penjualan kasir POS (pembeli, total, diskon, metode bayar & akun kas tujuan)
CREATE TABLE IF NOT EXISTS pos_penjualan (
  id SERIAL PRIMARY KEY,
  no_struk VARCHAR(40) NOT NULL UNIQUE,
  tanggal TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  nama_pembeli VARCHAR(120) NOT NULL DEFAULT 'Pembeli Umum',
  kontak_id INTEGER REFERENCES kontak(id) ON DELETE SET NULL,
  total_belanja NUMERIC(15, 2) NOT NULL DEFAULT 0,
  diskon NUMERIC(15, 2) NOT NULL DEFAULT 0,
  grand_total NUMERIC(15, 2) NOT NULL DEFAULT 0,
  metode_bayar VARCHAR(30) NOT NULL CHECK (metode_bayar IN ('TUNAI', 'TRANSFER', 'QRIS', 'KASBON_BELUM_BAYAR')),
  akun_kas_id INTEGER REFERENCES kas_akun(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [14] Rincian produk per struk POS (menyimpan snapshot nama, satuan & harga saat transaksi terjadi)
CREATE TABLE IF NOT EXISTS pos_penjualan_detail (
  id SERIAL PRIMARY KEY,
  penjualan_id INTEGER NOT NULL REFERENCES pos_penjualan(id) ON DELETE CASCADE,
  produk_id INTEGER NOT NULL REFERENCES pos_produk(id) ON DELETE RESTRICT,
  nama_produk_snapshot VARCHAR(120) NOT NULL,
  satuan_snapshot VARCHAR(30) NOT NULL,
  qty NUMERIC(12, 2) NOT NULL CHECK (qty > 0),
  harga_snapshot INTEGER NOT NULL,
  subtotal NUMERIC(15, 2) NOT NULL
);

-- 4. MODUL TABUNGAN BANK SAMPAH (PREFIX: bs_)

-- [15] Master kategori/jenis sampah Bank Sampah beserta harga warga, harga pengepul & panduan pilah
CREATE TABLE IF NOT EXISTS bs_kategori_sampah (
  id SERIAL PRIMARY KEY,
  kode VARCHAR(30) NOT NULL UNIQUE,
  nama_item VARCHAR(150) NOT NULL,
  kategori_utama VARCHAR(40) NOT NULL CHECK (kategori_utama IN ('Plastik', 'Kertas', 'Logam', 'Kaca', 'Lain-lain')),
  satuan VARCHAR(20) NOT NULL CHECK (satuan IN ('kg', 'liter')),
  harga_warga INTEGER NOT NULL DEFAULT 0,
  harga_pengepul INTEGER NOT NULL DEFAULT 0,
  panduan_pilah TEXT,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [16] Header nota setoran sampah dari warga ke Bank Sampah (total berat & total nilai rupiah untuk warga)
CREATE TABLE IF NOT EXISTS bs_setoran (
  id SERIAL PRIMARY KEY,
  no_nota VARCHAR(40) NOT NULL UNIQUE,
  warga_id INTEGER NOT NULL REFERENCES warga(id) ON DELETE RESTRICT,
  tanggal DATE NOT NULL,
  total_berat NUMERIC(12, 3) NOT NULL DEFAULT 0,
  total_nominal_warga NUMERIC(15, 2) NOT NULL DEFAULT 0,
  catatan TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [17] Rincian item sampah per nota setoran (menyimpan snapshot kode, nama, berat & harga saat setor)
CREATE TABLE IF NOT EXISTS bs_setoran_detail (
  id SERIAL PRIMARY KEY,
  setoran_id INTEGER NOT NULL REFERENCES bs_setoran(id) ON DELETE CASCADE,
  kategori_id INTEGER NOT NULL REFERENCES bs_kategori_sampah(id) ON DELETE RESTRICT,
  kode_snapshot VARCHAR(30) NOT NULL,
  nama_item_snapshot VARCHAR(150) NOT NULL,
  satuan_snapshot VARCHAR(20) NOT NULL,
  berat_qty NUMERIC(12, 3) NOT NULL CHECK (berat_qty > 0),
  harga_warga_snapshot INTEGER NOT NULL,
  harga_pengepul_snapshot INTEGER NOT NULL,
  subtotal_warga NUMERIC(15, 2) NOT NULL
);

-- [18] Pencatatan penarikan/pencairan saldo tabungan bank sampah oleh warga (Tunai, Transfer, Tahunan)
CREATE TABLE IF NOT EXISTS bs_penarikan (
  id SERIAL PRIMARY KEY,
  no_penarikan VARCHAR(40) NOT NULL UNIQUE,
  warga_id INTEGER NOT NULL REFERENCES warga(id) ON DELETE RESTRICT,
  tanggal DATE NOT NULL,
  metode VARCHAR(40) NOT NULL CHECK (metode IN ('Tunai', 'Transfer', 'Pencairan Tahunan')),
  nominal_tarik NUMERIC(15, 2) NOT NULL CHECK (nominal_tarik > 0),
  akun_kas_id INTEGER NOT NULL REFERENCES kas_akun(id) ON DELETE RESTRICT,
  keterangan TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [19] Buku mutasi/log keluar-masuk (KREDIT/DEBIT) saldo bank sampah per warga untuk riwayat audit
CREATE TABLE IF NOT EXISTS bs_mutasi_saldo (
  id SERIAL PRIMARY KEY,
  warga_id INTEGER NOT NULL REFERENCES warga(id) ON DELETE RESTRICT,
  jenis VARCHAR(10) NOT NULL CHECK (jenis IN ('KREDIT', 'DEBIT')),
  nominal NUMERIC(15, 2) NOT NULL,
  saldo_sebelum NUMERIC(15, 2) NOT NULL,
  saldo_sesudah NUMERIC(15, 2) NOT NULL,
  referensi_tipe VARCHAR(30) NOT NULL,
  referensi_id INTEGER,
  keterangan TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- [20] Pencatatan penjualan sampah terkumpul dari Bank Sampah ke pengepul (menambah saldo akun kas)
CREATE TABLE IF NOT EXISTS bs_jual_pengepul (
  id SERIAL PRIMARY KEY,
  no_transaksi VARCHAR(40) NOT NULL UNIQUE,
  tanggal DATE NOT NULL,
  kontak_id INTEGER REFERENCES kontak(id) ON DELETE SET NULL,
  nama_pengepul VARCHAR(120) NOT NULL,
  total_berat NUMERIC(12, 3) NOT NULL DEFAULT 0,
  total_nominal NUMERIC(15, 2) NOT NULL DEFAULT 0,
  akun_kas_id INTEGER NOT NULL REFERENCES kas_akun(id) ON DELETE RESTRICT,
  rincian_item JSONB DEFAULT '[]'::jsonb,
  keterangan TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_kas_transaksi_tanggal ON kas_transaksi(tanggal);
CREATE INDEX IF NOT EXISTS idx_kas_transaksi_akun ON kas_transaksi(akun_id);
CREATE INDEX IF NOT EXISTS idx_kas_pesanan_status ON kas_pesanan(status_bayar, status_pesanan);
CREATE INDEX IF NOT EXISTS idx_pos_penjualan_tanggal ON pos_penjualan(tanggal);
CREATE INDEX IF NOT EXISTS idx_bs_setoran_warga ON bs_setoran(warga_id);
CREATE INDEX IF NOT EXISTS idx_bs_mutasi_warga ON bs_mutasi_saldo(warga_id);

-- Trigger otomatis untuk memperbarui kolom updated_at saat UPDATE (setara ON UPDATE CURRENT_TIMESTAMP di MySQL)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_warga_updated_at ON warga;
CREATE TRIGGER trg_warga_updated_at BEFORE UPDATE ON warga FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kontak_updated_at ON kontak;
CREATE TRIGGER trg_kontak_updated_at BEFORE UPDATE ON kontak FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_akun_updated_at ON kas_akun;
CREATE TRIGGER trg_kas_akun_updated_at BEFORE UPDATE ON kas_akun FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_pesanan_updated_at ON kas_pesanan;
CREATE TRIGGER trg_kas_pesanan_updated_at BEFORE UPDATE ON kas_pesanan FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_hutang_piutang_updated_at ON kas_hutang_piutang;
CREATE TRIGGER trg_kas_hutang_piutang_updated_at BEFORE UPDATE ON kas_hutang_piutang FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_anggaran_updated_at ON kas_anggaran;
CREATE TRIGGER trg_kas_anggaran_updated_at BEFORE UPDATE ON kas_anggaran FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kas_tagihan_rutin_updated_at ON kas_tagihan_rutin;
CREATE TRIGGER trg_kas_tagihan_rutin_updated_at BEFORE UPDATE ON kas_tagihan_rutin FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_pos_produk_updated_at ON pos_produk;
CREATE TRIGGER trg_pos_produk_updated_at BEFORE UPDATE ON pos_produk FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_bs_kategori_sampah_updated_at ON bs_kategori_sampah;
CREATE TRIGGER trg_bs_kategori_sampah_updated_at BEFORE UPDATE ON bs_kategori_sampah FOR EACH ROW EXECUTE FUNCTION set_updated_at();
