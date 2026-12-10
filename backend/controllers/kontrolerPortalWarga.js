import { withRead, withTransaction } from '../config/basisData.js';
import { generateDocNo, handleControllerError, HttpError, todayDate, toNum } from '../utils/helpers.js';

export async function getTabunganPribadi(req, res) {
  try {
    const wargaId = Number(req.user?.warga_id);
    if (!wargaId) {
      throw new HttpError(404, 'Akun Anda belum terhubung dengan data Warga Bank Sampah. Hubungi pengurus.');
    }

    const result = await withRead(async (tx) => {
      const warga = await tx.getById('warga', wargaId);
      if (!warga) {
        throw new HttpError(404, 'Data warga tidak ditemukan.');
      }

      const [setoran, details, penarikan, hargaSampah] = await Promise.all([
        tx.getAll('bs_setoran', { warga_id: warga.id }, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('bs_setoran_detail'),
        tx.getAll('bs_penarikan', { warga_id: warga.id }, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('bs_kategori_sampah', {}, { orderBy: 'id', orderDir: 'ASC' }),
      ]);

      const detailMap = new Map();
      for (const d of details) {
        if (!detailMap.has(d.setoran_id)) detailMap.set(d.setoran_id, []);
        detailMap.get(d.setoran_id).push(d);
      }

      const totalBeratDisetor = setoran.reduce((s, st) => s + toNum(st.total_berat), 0);

      return {
        warga: {
          id: warga.id,
          kode_warga: warga.kode_warga,
          nama_warga: warga.nama_warga,
          alamat_blok: warga.alamat_blok,
          no_hp: warga.no_hp,
          saldo_bank_sampah: toNum(warga.saldo_bank_sampah),
          total_berat_disetor: Number(totalBeratDisetor.toFixed(3)),
          jumlah_setoran: setoran.length,
        },
        riwayat_setoran: setoran.map((s) => ({
          id: s.id,
          no_nota: s.no_nota,
          tanggal: s.tanggal,
          total_berat: s.total_berat,
          total_nominal_warga: s.total_nominal_warga,
          items: detailMap.get(s.id) || [],
        })),
        riwayat_penarikan: penarikan.map((p) => ({
          id: p.id,
          no_penarikan: p.no_penarikan,
          tanggal: p.tanggal,
          metode: p.metode,
          nominal: p.nominal,
          keterangan: p.keterangan,
        })),
        daftar_harga_sampah: hargaSampah.filter((h) => h.status_aktif),
      };
    });

    return res.json({ success: true, data: result });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat tabungan pribadi.');
  }
}

export async function listProdukWarga(req, res) {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const kategori = String(req.query.kategori || '').trim();

    let rows = await withRead((tx) => tx.getAll('pos_produk', {}, { orderBy: 'kode_produk', orderDir: 'ASC' }));
    rows = rows.filter((p) => Boolean(p.status_aktif));
    if (kategori) rows = rows.filter((p) => p.kategori === kategori);
    if (q) {
      rows = rows.filter(
        (p) =>
          String(p.kode_produk || '').toLowerCase().includes(q) ||
          String(p.nama_produk || '').toLowerCase().includes(q)
      );
    }

    return res.json({ success: true, data: rows });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat katalog produk panen.');
  }
}

export async function listPesananWarga(req, res) {
  try {
    const userId = Number(req.user.id);
    const data = await withRead(async (tx) => {
      const [orders, details] = await Promise.all([
        tx.getAll('kas_pesanan', { user_id: userId }, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('kas_pesanan_detail'),
      ]);

      const detailMap = new Map();
      for (const d of details) {
        if (!detailMap.has(d.pesanan_id)) detailMap.set(d.pesanan_id, []);
        detailMap.get(d.pesanan_id).push(d);
      }

      return orders.map((o) => ({
        ...o,
        items: detailMap.get(o.id) || [],
      }));
    });

    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat daftar pesanan Anda.');
  }
}

export async function createPesananWarga(req, res) {
  try {
    const { items = [], tanggal_ambil_kirim = null, catatan = '' } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      throw new HttpError(400, 'Pilih minimal 1 produk sebelum membuat pesanan.');
    }

    const result = await withTransaction(async (tx) => {
      const produkList = await tx.getAll('pos_produk');
      const produkMap = new Map(produkList.map((p) => [Number(p.id), p]));

      let warga = null;
      if (req.user?.warga_id) {
        warga = await tx.getById('warga', Number(req.user.warga_id));
      }

      let totalNominal = 0;
      const cleanItems = items.map((it) => {
        const produkId = Number(it.produk_id);
        const qty = toNum(it.qty);
        const produk = produkMap.get(produkId);
        if (!produk || !produk.status_aktif) {
          throw new HttpError(400, 'Salah satu produk tidak tersedia.');
        }
        if (qty <= 0) {
          throw new HttpError(400, `Jumlah untuk ${produk.nama_produk} harus lebih dari 0.`);
        }
        const harga = toNum(produk.harga_jual);
        const subtotal = Math.round(qty * harga);
        totalNominal += subtotal;
        return {
          produk_id: produk.id,
          nama_item: produk.nama_produk,
          qty,
          satuan: produk.satuan || 'pcs',
          harga_satuan: harga,
          subtotal,
        };
      });

      const noPesanan = generateDocNo('PSN');
      const namaPemesan = warga?.kode_warga
        ? `${req.user.nama} (${warga.kode_warga})`
        : req.user.nama;

      const pesanan = await tx.insert('kas_pesanan', {
        no_pesanan: noPesanan,
        tanggal_pesan: todayDate(),
        tanggal_ambil_kirim: tanggal_ambil_kirim || null,
        kontak_id: null,
        nama_pemesan: namaPemesan,
        no_hp_pemesan: req.user.no_hp || warga?.no_hp || '',
        total_nominal: totalNominal,
        status_bayar: 'BELUM_BAYAR',
        nominal_dibayar: 0,
        sisa_tagihan: totalNominal,
        akun_kas_id: null,
        status_pesanan: 'DIPESAN',
        catatan: String(catatan || '').trim(),
        user_id: req.user.id,
      });

      const insertedItems = [];
      for (const item of cleanItems) {
        const det = await tx.insert('kas_pesanan_detail', {
          pesanan_id: pesanan.id,
          ...item,
        });
        insertedItems.push(det);
      }

      return { ...pesanan, items: insertedItems };
    });

    return res.status(201).json({
      success: true,
      data: result,
      message: 'Pesanan berhasil dikirim ke pengurus SakuBumi!',
    });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal membuat pesanan.');
  }
}
