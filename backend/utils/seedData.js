import bcrypt from 'bcryptjs';
import { withTransaction } from '../config/basisData.js';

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

export async function ensureSeeded() {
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

    const existingAkun = await tx.getAll('kas_akun');
    if (existingAkun.length === 0) {
      await tx.insert('kas_akun', { nama_akun: 'Kas Tunai Bendahara', jenis: 'TUNAI', nomor_rekening: '-', saldo_saat_ini: 2500000 });
      await tx.insert('kas_akun', { nama_akun: 'Kas Kasir POS', jenis: 'TUNAI', nomor_rekening: '-', saldo_saat_ini: 500000 });
      await tx.insert('kas_akun', { nama_akun: 'Kas Tabungan Bank Sampah', jenis: 'TUNAI', nomor_rekening: '-', saldo_saat_ini: 1500000 });
      await tx.insert('kas_akun', { nama_akun: 'Rekening Bank BJB', jenis: 'BANK', nomor_rekening: '0012-3456-7890', saldo_saat_ini: 5000000 });
    }

    const existingWarga = await tx.getAll('warga');
    if (existingWarga.length === 0) {
      const w1 = await tx.insert('warga', { kode_warga: 'BH-001', nama_warga: 'Ibu Siti Aminah', alamat_blok: 'Blok A-01', no_hp: '081234567801', saldo_bank_sampah: 45000, status_aktif: true });
      const w2 = await tx.insert('warga', { kode_warga: 'BH-002', nama_warga: 'Bapak Budi Santoso', alamat_blok: 'Blok B-04', no_hp: '081234567802', saldo_bank_sampah: 32500, status_aktif: true });
      const w3 = await tx.insert('warga', { kode_warga: 'BH-003', nama_warga: 'Ibu Rina Marlina', alamat_blok: 'Blok C-12', no_hp: '081234567803', saldo_bank_sampah: 0, status_aktif: true });

      await tx.insert('kontak', { tipe_kontak: 'WARGA', warga_id: w1.id, nama: w1.nama_warga, no_hp: w1.no_hp, alamat: w1.alamat_blok, catatan: 'Nasabah aktif Bank Sampah' });
      await tx.insert('kontak', { tipe_kontak: 'WARGA', warga_id: w2.id, nama: w2.nama_warga, no_hp: w2.no_hp, alamat: w2.alamat_blok, catatan: 'Nasabah aktif Bank Sampah' });
      await tx.insert('kontak', { tipe_kontak: 'WARGA', warga_id: w3.id, nama: w3.nama_warga, no_hp: w3.no_hp, alamat: w3.alamat_blok, catatan: 'Warga Blok C' });
      await tx.insert('kontak', { tipe_kontak: 'SUPPLIER', warga_id: null, nama: 'Toko Tani & Pakan Jaya', no_hp: '081399887766', alamat: 'Jl. Raya Kebun No. 12', catatan: 'Supplier bibit & pakan lele' });
      await tx.insert('kontak', { tipe_kontak: 'PENGEPUL_SAMPAH', warga_id: null, nama: 'Pengepul Berkah Mandiri', no_hp: '081377665544', alamat: 'Kawasan Industri Cikubang', catatan: 'Mitra angkut sampah terpilah' });
      await tx.insert('kontak', { tipe_kontak: 'PEMBELI_LUAR', warga_id: null, nama: 'Warung Sayur Bu Tuti', no_hp: '081355443322', alamat: 'Pasar Minggu RW 05', catatan: 'Pelanggan tetap kangkung & lele' });
    }

    const existingProduk = await tx.getAll('pos_produk');
    if (existingProduk.length === 0) {
      const sampleProduk = [
        { kode_produk: 'PRD-001', nama_produk: 'Kangkung Hidroponik', kategori: 'Sayuran', satuan: 'ikat', harga_jual: 4000, stok: 35, status_aktif: true },
        { kode_produk: 'PRD-002', nama_produk: 'Bayam Hijau Segar', kategori: 'Sayuran', satuan: 'ikat', harga_jual: 3500, stok: 25, status_aktif: true },
        { kode_produk: 'PRD-003', nama_produk: 'Anggur Jupiter', kategori: 'Buah', satuan: 'kg', harga_jual: 75000, stok: 8.5, status_aktif: true },
        { kode_produk: 'PRD-004', nama_produk: 'Ikan Lele Segar', kategori: 'Perikanan', satuan: 'kg', harga_jual: 28000, stok: 15, status_aktif: true },
        { kode_produk: 'PRD-005', nama_produk: 'Pakcoy Organik', kategori: 'Sayuran', satuan: 'pack', harga_jual: 6000, stok: 20, status_aktif: true },
        { kode_produk: 'PRD-006', nama_produk: 'Keripik Bayam Renyah', kategori: 'Olahan', satuan: 'pack', harga_jual: 12000, stok: 18, status_aktif: true },
      ];
      for (const p of sampleProduk) {
        await tx.insert('pos_produk', p);
      }
    }

    const existingKategori = await tx.getAll('bs_kategori_sampah');
    if (existingKategori.length === 0) {
      for (const item of BANK_SAMPAH_33_ITEMS) {
        await tx.insert('bs_kategori_sampah', {
          ...item,
          status_aktif: true,
        });
      }
    }

    const existingTagihan = await tx.getAll('kas_tagihan_rutin');
    if (existingTagihan.length === 0) {
      await tx.insert('kas_tagihan_rutin', {
        nama_tagihan: 'Listrik Kolam Lele & Greenhouse',
        kategori_kas: 'Listrik & Air',
        nominal_estimasi: 250000,
        tanggal_jatuh_tempo: 20,
        status_bulan_ini: 'BELUM_BAYAR',
        periode_terakhir_dibayar: null,
      });
      await tx.insert('kas_tagihan_rutin', {
        nama_tagihan: 'Internet Posko Bumi Hade',
        kategori_kas: 'Operasional',
        nominal_estimasi: 175000,
        tanggal_jatuh_tempo: 15,
        status_bulan_ini: 'BELUM_BAYAR',
        periode_terakhir_dibayar: null,
      });
    }

    return { ok: true };
  });
}
