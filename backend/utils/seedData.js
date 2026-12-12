import bcrypt from 'bcryptjs';
import { ensureSchemaCompat, withTransaction } from '../config/basisData.js';

export const BANK_SAMPAH_33_ITEMS = [
  // Plastik (19)
  { kode: 'P5', nama_item: 'PP Gelas (Potong Bibir)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 3500, harga_pengepul: 4800, panduan_pilah: 'Bersih, kering, bibir gelas dipotong, tanpa sedotan/tutup.' },
  { kode: 'P7', nama_item: 'Ember Warna (Selain Hitam & Abu)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 2500, harga_pengepul: 3500, panduan_pilah: 'Selain warna hitam dan abu-abu, bebas gagang besi.' },
  { kode: 'P7-TUTUP', nama_item: 'Tutup Botol (Selain Hitam)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 3000, harga_pengepul: 4200, panduan_pilah: 'Tutup botol plastik warna selain hitam, bersih.' },
  { kode: 'P8', nama_item: 'Ember Hitam (Hitam & Abu-Abu)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 1800, harga_pengepul: 2600, panduan_pilah: 'Ember atau wadah plastik warna hitam dan abu-abu.' },
  { kode: 'P9', nama_item: 'Gelas Minuman (Berwarna/Berlabel & Bibir P5)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 2000, harga_pengepul: 3000, panduan_pilah: 'Gelas minuman berwarna/sablon serta potongan bibir P5.' },
  { kode: 'P12', nama_item: 'Botol PET Bening (Tanpa Tutup)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 4000, harga_pengepul: 5500, panduan_pilah: 'Botol bening transparan, lepas tutup dan label, remukkan.' },
  { kode: 'P14', nama_item: 'Botol PET Warna (Hijau & Biru, Tanpa Tutup)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 2800, harga_pengepul: 4000, panduan_pilah: 'Botol PET hijau/biru tanpa tutup.' },
  { kode: 'P17', nama_item: 'Keresek & HD Lembaran (Bersih Kering)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 1000, harga_pengepul: 1600, panduan_pilah: 'Kantong keresek bersih dan kering, tidak berminyak.' },
  { kode: 'P20', nama_item: 'Kerasan (Mainan, Helm, Botol Yakult Tanpa Tutup)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 1500, harga_pengepul: 2300, panduan_pilah: 'Plastik keras non-PVC tanpa komponen logam.' },
  { kode: 'P21', nama_item: 'Plastik Keras Bening / Kristal', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 2200, harga_pengepul: 3200, panduan_pilah: 'Wadah mika tebal, toples keras bening.' },
  { kode: 'P22', nama_item: 'Styrofoam Tebal', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 1000, harga_pengepul: 1800, panduan_pilah: 'Styrofoam pelindung elektronik tebal, bersih dan kering.' },
  { kode: 'P29', nama_item: 'Tutup Galon', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 3200, harga_pengepul: 4500, panduan_pilah: 'Tutup galon LDPE bersih.' },
  { kode: 'P31', nama_item: 'Galon Utuh (Selain Le Minerale)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 4500, harga_pengepul: 6000, panduan_pilah: 'Galon PC utuh selain merek Le Minerale.' },
  { kode: 'LE-MINERALE', nama_item: 'Galon Le Minerale (Utuh)', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 3500, harga_pengepul: 5000, panduan_pilah: 'Galon PET Le Minerale dalam kondisi utuh.' },
  { kode: 'P37', nama_item: 'Plastik Bening PE/PP/OPP Polos', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 1800, harga_pengepul: 2700, panduan_pilah: 'Plastik kemasan bening polos, bersih dan kering.' },
  { kode: 'BW-BENING', nama_item: 'Bubble Wrap Bening', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 1500, harga_pengepul: 2400, panduan_pilah: 'Bubble wrap warna bening, bebas lakban berlebih.' },
  { kode: 'BW-WARNA', nama_item: 'Bubble Wrap Warna', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 1000, harga_pengepul: 1800, panduan_pilah: 'Bubble wrap hitam/pink/warna lainnya.' },
  { kode: 'P38', nama_item: 'Plastik Minuman Campur', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 800, harga_pengepul: 1400, panduan_pilah: 'Kemasan sachet/pouch minuman bersih kering.' },
  { kode: 'P39', nama_item: 'Sampah Campuran Belum Terpilah', kategori_utama: 'Plastik', satuan: 'kg', harga_warga: 500, harga_pengepul: 1000, panduan_pilah: 'Anorganik campuran yang belum dipilah detail (non-organik).' },

  // Kertas (8)
  { kode: 'K1', nama_item: 'Arsip (HVS, Buku Tanpa Cover)', kategori_utama: 'Kertas', satuan: 'kg', harga_warga: 2500, harga_pengepul: 3500, panduan_pilah: 'Kertas HVS putih, buku tulis tanpa sampul tebal.' },
  { kode: 'K2', nama_item: 'Tetrapack', kategori_utama: 'Kertas', satuan: 'kg', harga_warga: 1200, harga_pengepul: 1900, panduan_pilah: 'Kemasan susu/minuman UHT, bilas dan pipihkan.' },
  { kode: 'K3', nama_item: 'Kertas Buram', kategori_utama: 'Kertas', satuan: 'kg', harga_warga: 1600, harga_pengepul: 2400, panduan_pilah: 'Kertas buram/LKS kering.' },
  { kode: 'K4', nama_item: 'Koran Bekas', kategori_utama: 'Kertas', satuan: 'kg', harga_warga: 2200, harga_pengepul: 3200, panduan_pilah: 'Koran bekas utuh/terlipat rapi, tidak basah.' },
  { kode: 'K5', nama_item: 'Majalah, Duplek, Karton & Cover Buku', kategori_utama: 'Kertas', satuan: 'kg', harga_warga: 1300, harga_pengepul: 2000, panduan_pilah: 'Kertas duplek kemasan makanan/obat, majalah, cover buku.' },
  { kode: 'K6', nama_item: 'Dus Tebal / Kardus Cokelat', kategori_utama: 'Kertas', satuan: 'kg', harga_warga: 2000, harga_pengepul: 2900, panduan_pilah: 'Kardus cokelat kering, dilipat rata.' },
  { kode: 'K7', nama_item: 'Kertas & Karton Campur', kategori_utama: 'Kertas', satuan: 'kg', harga_warga: 1100, harga_pengepul: 1700, panduan_pilah: 'Campuran kertas dan karton kering.' },
  { kode: 'K9', nama_item: 'Duplek Telur / Egg Tray Utuh', kategori_utama: 'Kertas', satuan: 'kg', harga_warga: 1000, harga_pengepul: 1600, panduan_pilah: 'Wadah telur kertas kondisi utuh dan kering.' },

  // Logam (3)
  { kode: 'S1', nama_item: 'Seng', kategori_utama: 'Logam', satuan: 'kg', harga_warga: 2500, harga_pengepul: 3500, panduan_pilah: 'Kaleng seng/biskuit/cat bersih.' },
  { kode: 'BS2', nama_item: 'Besi', kategori_utama: 'Logam', satuan: 'kg', harga_warga: 4000, harga_pengepul: 5500, panduan_pilah: 'Besi tua, paku, rangka logam.' },
  { kode: 'A3', nama_item: 'Aluminium', kategori_utama: 'Logam', satuan: 'kg', harga_warga: 12000, harga_pengepul: 15500, panduan_pilah: 'Kaleng minuman aluminium, panci aluminium.' },

  // Kaca (1)
  { kode: 'B8', nama_item: 'Botol Kaca / Beling', kategori_utama: 'Kaca', satuan: 'kg', harga_warga: 700, harga_pengepul: 1200, panduan_pilah: 'Botol kaca sirup/kecap utuh atau beling aman terkemas.' },

  // Lain-lain (2)
  { kode: 'JELANTAH', nama_item: 'Minyak Jelantah', kategori_utama: 'Lain-lain', satuan: 'liter', harga_warga: 5500, harga_pengepul: 7500, panduan_pilah: 'Minyak goreng bekas disaring, masukkan ke botol/jerigen tertutup.' },
  { kode: 'B3-ELEKTRONIK', nama_item: 'Baterai, Kabel, Lampu (Donasi B3)', kategori_utama: 'Lain-lain', satuan: 'kg', harga_warga: 0, harga_pengepul: 0, panduan_pilah: 'Limbah B3 rumah tangga (Donasi Rp 0 untuk pengelolaan aman).' },
];

export const POS_PRODUK_DEFAULT = [
  { kode_produk: 'PRD-001', nama_produk: 'Terong', kategori: 'Sayuran', satuan: 'Kg', harga_jual: 15000, stok: 10 },
  { kode_produk: 'PRD-002', nama_produk: 'Ayam', kategori: 'Olahan', satuan: 'Kg', harga_jual: 72000, stok: 10 },
  { kode_produk: 'PRD-003', nama_produk: 'Jagung Ketan', kategori: 'Sayuran', satuan: 'Bungkus', harga_jual: 20000, stok: 10 },
  { kode_produk: 'PRD-004', nama_produk: 'Pepaya', kategori: 'Buah', satuan: 'Kg', harga_jual: 15000, stok: 10 },
  { kode_produk: 'PRD-005', nama_produk: 'Cabe', kategori: 'Sayuran', satuan: 'Ons', harga_jual: 7000, stok: 10 },
  { kode_produk: 'PRD-006', nama_produk: 'Pakcoy', kategori: 'Sayuran', satuan: 'Bungkus', harga_jual: 10000, stok: 10 },
  { kode_produk: 'PRD-007', nama_produk: 'Bayam', kategori: 'Sayuran', satuan: 'Bungkus', harga_jual: 10000, stok: 10 },
  { kode_produk: 'PRD-008', nama_produk: 'Selada Romaine', kategori: 'Sayuran', satuan: 'Bungkus', harga_jual: 10000, stok: 10 },
  { kode_produk: 'PRD-010', nama_produk: 'Bawang Merah', kategori: 'Sayuran', satuan: 'Bungkus', harga_jual: 15000, stok: 10 },
  { kode_produk: 'PRD-011', nama_produk: 'Rimpang', kategori: 'Olahan', satuan: 'Botol', harga_jual: 12500, stok: 10 },
  { kode_produk: 'PRD-012', nama_produk: 'Lele', kategori: 'Perikanan', satuan: 'Kg', harga_jual: 27500, stok: 10 },
  { kode_produk: 'PRD-013', nama_produk: 'Kangkung', kategori: 'Sayuran', satuan: 'Bungkus', harga_jual: 10000, stok: 10 },
];

export const KAS_AKUN_DEFAULT = [
  { nama_akun: 'Tunai Mart', jenis: 'TUNAI', unit_usaha: 'MART', nomor_rekening: '-', saldo_saat_ini: 0, is_default: true },
  { nama_akun: 'QRIS Mart', jenis: 'EWALLET', unit_usaha: 'MART', nomor_rekening: 'QRIS-MART', saldo_saat_ini: 0, is_default: true },
  { nama_akun: 'Tunai Bank Sampah', jenis: 'TUNAI', unit_usaha: 'BANK_SAMPAH', nomor_rekening: '-', saldo_saat_ini: 0, is_default: true },
  { nama_akun: 'QRIS Bank Sampah', jenis: 'EWALLET', unit_usaha: 'BANK_SAMPAH', nomor_rekening: 'QRIS-BANKSAMPAH', saldo_saat_ini: 0, is_default: true },
];

export async function ensureSeeded() {
  await ensureSchemaCompat();
  return withTransaction(async (tx) => {
    const existingUsers = await tx.getAll('users');
    if (existingUsers.length === 0) {
      const adminHash = await bcrypt.hash('admin123', 10);
      const pendampingHash = await bcrypt.hash('pendamping123', 10);

      await tx.insert('users', {
        nama: 'Pengurus Utama Bumi Hade',
        username: 'admin',
        email: 'admin@bumihade.id',
        password_hash: adminHash,
        no_hp: '081200000001',
        role: 'ADMIN',
        izin_modul: ['KAS', 'POS', 'BANK_SAMPAH'],
        status_aktif: true,
      });

      await tx.insert('users', {
        nama: 'Pendamping Lapangan',
        username: 'pendamping',
        email: 'pendamping@bumihade.id',
        password_hash: pendampingHash,
        no_hp: '081200000002',
        role: 'PENDAMPING_ADMIN',
        izin_modul: ['POS', 'BANK_SAMPAH'],
        status_aktif: true,
      });
    }

    const existingKategori = await tx.getAll('bs_kategori_sampah');
    const existingKategoriCodes = new Set(
      existingKategori.map((k) => String(k.kode || '').trim().toUpperCase())
    );
    for (const item of BANK_SAMPAH_33_ITEMS) {
      if (!existingKategoriCodes.has(item.kode.toUpperCase())) {
        await tx.insert('bs_kategori_sampah', {
          ...item,
          status_aktif: true,
        });
      }
    }

    const existingAkun = await tx.getAll('kas_akun');
    if (existingAkun.length === 0) {
      for (const akun of KAS_AKUN_DEFAULT) {
        await tx.insert('kas_akun', akun);
      }
    }

    const existingProduk = await tx.getAll('pos_produk');
    const existingNames = new Set(existingProduk.map((p) => String(p.nama_produk || '').trim().toLowerCase()));
    const existingCodes = new Set(existingProduk.map((p) => String(p.kode_produk || '').trim().toUpperCase()));
    for (const item of POS_PRODUK_DEFAULT) {
      if (
        !existingNames.has(item.nama_produk.toLowerCase()) &&
        !existingCodes.has(item.kode_produk.toUpperCase())
      ) {
        await tx.insert('pos_produk', {
          ...item,
          gambar_url: null,
          status_aktif: true,
        });
      }
    }

    return { ok: true };
  });
}
