import { withRead, withTransaction } from '../config/basisData.js';
import {
  assertAkunUnitUsaha,
  generateDocNo,
  handleControllerError,
  HttpError,
  recordKasTransaction,
  todayDate,
  toNum,
} from '../utils/helpers.js';

const KATEGORI_POS = ['Sayuran', 'Buah', 'Perikanan', 'Olahan'];
const METODE_POS = ['TUNAI', 'TRANSFER', 'QRIS', 'KASBON_BELUM_BAYAR'];

export async function listProduk(req, res) {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const kategori = req.query.kategori || '';
    const hanyaAktif = req.query.aktif === 'true';

    let rows = await withRead((tx) => tx.getAll('pos_produk', {}, { orderBy: 'kode_produk', orderDir: 'ASC' }));
    if (hanyaAktif) rows = rows.filter((p) => p.status_aktif);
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
    return handleControllerError(res, err, 'Gagal memuat produk POS.');
  }
}

export async function createProduk(req, res) {
  try {
    const {
      kode_produk,
      nama_produk,
      kategori = 'Sayuran',
      satuan = 'ikat',
      harga_jual,
      stok = 0,
      gambar_url = null,
      status_aktif = true,
    } = req.body;
    if (!nama_produk || toNum(harga_jual) < 0) {
      throw new HttpError(400, 'Nama produk dan harga jual wajib diisi.');
    }
    if (!KATEGORI_POS.includes(kategori)) {
      throw new HttpError(400, 'Kategori produk tidak valid.');
    }

    const created = await withTransaction(async (tx) => {
      const existing = await tx.getAll('pos_produk');
      let kode = kode_produk ? String(kode_produk).trim().toUpperCase() : '';
      if (!kode) {
        let maxSeq = 0;
        for (const p of existing) {
          const m = String(p.kode_produk || '').match(/^PRD-(\d+)$/i);
          if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
        }
        kode = `PRD-${String(maxSeq + 1).padStart(3, '0')}`;
      }
      if (existing.some((p) => String(p.kode_produk).toUpperCase() === kode)) {
        throw new HttpError(400, `Kode produk ${kode} sudah digunakan.`);
      }

      return tx.insert('pos_produk', {
        kode_produk: kode,
        nama_produk: String(nama_produk).trim(),
        kategori,
        satuan: String(satuan).trim(),
        harga_jual: Math.round(toNum(harga_jual)),
        stok: toNum(stok),
        gambar_url: gambar_url ? String(gambar_url).trim() : null,
        status_aktif: Boolean(status_aktif),
      });
    });

    return res.status(201).json({ success: true, data: created, message: 'Produk panen berhasil ditambahkan.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menambah produk panen.');
  }
}

export async function updateProduk(req, res) {
  try {
    const id = Number(req.params.id);
    const { kode_produk, nama_produk, kategori, satuan, harga_jual, stok, gambar_url, status_aktif } = req.body;

    const updated = await withTransaction(async (tx) => {
      const target = await tx.getById('pos_produk', id);
      if (!target) throw new HttpError(404, 'Produk tidak ditemukan.');
      if (kategori && !KATEGORI_POS.includes(kategori)) {
        throw new HttpError(400, 'Kategori produk tidak valid.');
      }

      const nextKode = kode_produk ? String(kode_produk).trim().toUpperCase() : target.kode_produk;
      const existing = await tx.getAll('pos_produk');
      if (existing.some((p) => p.id !== id && String(p.kode_produk).toUpperCase() === nextKode)) {
        throw new HttpError(400, `Kode produk ${nextKode} sudah digunakan.`);
      }

      return tx.updateById('pos_produk', id, {
        kode_produk: nextKode,
        nama_produk: nama_produk !== undefined ? String(nama_produk).trim() : target.nama_produk,
        kategori: kategori || target.kategori,
        satuan: satuan !== undefined ? String(satuan).trim() : target.satuan,
        harga_jual: harga_jual !== undefined ? Math.round(toNum(harga_jual)) : target.harga_jual,
        stok: stok !== undefined ? toNum(stok) : target.stok,
        gambar_url: gambar_url !== undefined ? (gambar_url ? String(gambar_url).trim() : null) : (target.gambar_url ?? null),
        status_aktif: status_aktif !== undefined ? Boolean(status_aktif) : Boolean(target.status_aktif),
      });
    });

    return res.json({ success: true, data: updated, message: 'Produk berhasil diperbarui.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memperbarui produk.');
  }
}

export async function deleteProduk(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) throw new HttpError(400, 'ID produk tidak valid.');

    await withTransaction(async (tx) => {
      const target = await tx.getById('pos_produk', id);
      if (!target) throw new HttpError(404, 'Produk tidak ditemukan.');

      const usedInPenjualan = await tx.getAll('pos_penjualan_detail', { produk_id: id });
      if (usedInPenjualan.length > 0) {
        throw new HttpError(
          400,
          `Produk "${target.nama_produk}" sudah tercatat di riwayat penjualan. Nonaktifkan statusnya saja jika tidak dijual lagi.`
        );
      }

      await tx.deleteById('pos_produk', id);
    });

    return res.json({ success: true, message: 'Produk berhasil dihapus.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menghapus produk.');
  }
}

export async function checkoutPos(req, res) {
  try {
    const {
      tanggal = new Date().toISOString(),
      nama_pembeli = 'Pembeli Umum',
      kontak_id = null,
      diskon = 0,
      metode_bayar = 'TUNAI',
      akun_kas_id = null,
      items = [],
    } = req.body;

    // ATURAN PEMISAHAN DANA: Tolak metode selain TUNAI, TRANSFER, QRIS, KASBON_BELUM_BAYAR
    if (!METODE_POS.includes(metode_bayar)) {
      throw new HttpError(
        400,
        'Metode pembayaran tidak valid. Tabungan Bank Sampah tidak dapat digunakan untuk pembayaran POS.'
      );
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw new HttpError(400, 'Keranjang belanja POS masih kosong.');
    }

    const result = await withTransaction(async (tx) => {
      let resolvedNamaPembeli = String(nama_pembeli || 'Pembeli Umum').trim() || 'Pembeli Umum';
      let resolvedKontakId = kontak_id ? Number(kontak_id) : null;

      if (resolvedKontakId) {
        const k = await tx.getById('kontak', resolvedKontakId);
        if (!k) throw new HttpError(404, 'Kontak pembeli tidak ditemukan.');
        resolvedNamaPembeli = k.nama;
      }

      if (metode_bayar === 'KASBON_BELUM_BAYAR' && !resolvedKontakId) {
        throw new HttpError(400, 'Metode KASBON / Belum Bayar wajib memilih Kontak Pembeli.');
      }
      if (metode_bayar !== 'KASBON_BELUM_BAYAR' && !akun_kas_id) {
        throw new HttpError(400, 'Pilih dompet/rekening kasir penerima pembayaran.');
      }
      if (metode_bayar !== 'KASBON_BELUM_BAYAR') {
        const akunKas = await tx.getById('kas_akun', Number(akun_kas_id));
        assertAkunUnitUsaha(akunKas, 'MART', 'pembayaran belanja Mart / POS');
      }

      let totalBelanja = 0;
      const preparedDetails = [];

      for (const item of items) {
        const produkId = Number(item.produk_id);
        const qty = toNum(item.qty);
        if (!produkId || qty <= 0) {
          throw new HttpError(400, 'Item POS tidak valid (qty harus > 0).');
        }
        const produk = await tx.getById('pos_produk', produkId);
        if (!produk) {
          throw new HttpError(404, `Produk ID ${produkId} tidak ditemukan.`);
        }
        if (toNum(produk.stok) < qty) {
          throw new HttpError(
            400,
            `Stok ${produk.nama_produk} tidak mencukupi (tersedia ${produk.stok} ${produk.satuan}, diminta ${qty}).`
          );
        }

        // Potong stok secara atomik
        await tx.increment('pos_produk', produk.id, 'stok', -qty);

        const hargaSnapshot = Math.round(toNum(produk.harga_jual));
        const subtotal = Math.round(qty * hargaSnapshot);
        totalBelanja += subtotal;

        preparedDetails.push({
          produk_id: produk.id,
          nama_produk_snapshot: produk.nama_produk,
          satuan_snapshot: produk.satuan,
          qty,
          harga_snapshot: hargaSnapshot,
          subtotal,
        });
      }

      const disc = Math.max(0, Math.round(toNum(diskon)));
      const grandTotal = Math.max(0, totalBelanja - disc);
      const tglStr = String(tanggal).slice(0, 10) || todayDate();
      const no_struk = await generateDocNo(tx, 'pos_penjualan', 'no_struk', 'POS', tglStr);

      const penjualan = await tx.insert('pos_penjualan', {
        no_struk,
        tanggal: String(tanggal).length > 10 ? tanggal : `${tglStr}T${new Date().toTimeString().slice(0, 8)}`,
        nama_pembeli: resolvedNamaPembeli,
        kontak_id: resolvedKontakId,
        total_belanja: totalBelanja,
        diskon: disc,
        grand_total: grandTotal,
        metode_bayar,
        akun_kas_id: metode_bayar !== 'KASBON_BELUM_BAYAR' ? Number(akun_kas_id) : null,
        user_id: req.user.id,
      });

      const savedDetails = [];
      for (const det of preparedDetails) {
        const d = await tx.insert('pos_penjualan_detail', {
          penjualan_id: penjualan.id,
          ...det,
        });
        savedDetails.push(d);
      }

      if (metode_bayar === 'KASBON_BELUM_BAYAR') {
        await tx.insert('kas_hutang_piutang', {
          jenis: 'PIUTANG',
          kontak_id: resolvedKontakId,
          tanggal: tglStr,
          jatuh_tempo: null,
          total_nominal: grandTotal,
          sisa_nominal: grandTotal,
          status: 'BELUM_LUNAS',
          keterangan: `Kasbon POS ${no_struk} (${resolvedNamaPembeli})`,
          sumber_modul: 'POS_PANEN',
          referensi_id: penjualan.id,
          user_id: req.user.id,
        });
      } else if (grandTotal > 0) {
        await recordKasTransaction(tx, {
          tanggal: tglStr,
          jenis: 'MASUK',
          akun_id: akun_kas_id,
          kategori_kas: 'Penjualan POS Buruan Hade',
          sumber_modul: 'POS_PANEN',
          referensi_id: penjualan.id,
          nominal: grandTotal,
          keterangan: `Penjualan POS ${no_struk} (${metode_bayar}) - ${resolvedNamaPembeli}`,
          user_id: req.user.id,
        });
      }

      return { ...penjualan, items: savedDetails };
    });

    return res.status(201).json({ success: true, data: result, message: 'Transaksi POS berhasil diproses.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memproses transaksi POS.');
  }
}

export async function listPenjualan(req, res) {
  try {
    const { start, end, metode_bayar, q } = req.query;
    const data = await withRead(async (tx) => {
      const [sales, details, akun] = await Promise.all([
        tx.getAll('pos_penjualan', {}, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('pos_penjualan_detail'),
        tx.getAll('kas_akun'),
      ]);
      const akunMap = new Map(akun.map((a) => [a.id, a.nama_akun]));
      const detailMap = new Map();
      for (const d of details) {
        if (!detailMap.has(d.penjualan_id)) detailMap.set(d.penjualan_id, []);
        detailMap.get(d.penjualan_id).push(d);
      }

      let rows = sales.map((s) => ({
        ...s,
        nama_akun: s.akun_kas_id ? akunMap.get(s.akun_kas_id) || '-' : null,
        items: detailMap.get(s.id) || [],
      }));

      if (start) rows = rows.filter((r) => String(r.tanggal).slice(0, 10) >= start);
      if (end) rows = rows.filter((r) => String(r.tanggal).slice(0, 10) <= end);
      if (metode_bayar) rows = rows.filter((r) => r.metode_bayar === metode_bayar);
      if (q) {
        const kw = String(q).toLowerCase();
        rows = rows.filter(
          (r) =>
            String(r.no_struk || '').toLowerCase().includes(kw) ||
            String(r.nama_pembeli || '').toLowerCase().includes(kw)
        );
      }
      return rows;
    });

    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat riwayat penjualan POS.');
  }
}
