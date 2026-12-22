import { withRead, withTransaction } from '../config/basisData.js';
import { handleControllerError, HttpError, toNum } from '../utils/helpers.js';

const KATEGORI_POS = ['Sayuran', 'Buah', 'Perikanan', 'Olahan', 'Ternak'];

export async function listProduk(req, res) {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const kategori = req.query.kategori || '';
    const hanyaAktif = req.query.aktif === 'true';

    let rows = await withRead((tx) => tx.getAll('produk', {}, { orderBy: 'kode_produk', orderDir: 'ASC' }));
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
    return handleControllerError(res, err, 'Gagal memuat produk panen.');
  }
}

export async function createProduk(req, res) {
  try {
    const {
      kode_produk,
      nama_produk,
      kategori = 'Sayuran',
      satuan = 'ikat',
      berat_gram = null,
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

    const parsedBeratGram =
      berat_gram !== undefined && berat_gram !== null && String(berat_gram).trim() !== ''
        ? Math.round(toNum(berat_gram))
        : null;
    if (parsedBeratGram !== null && parsedBeratGram < 0) {
      throw new HttpError(400, 'Berat per satuan tidak boleh negatif.');
    }

    const created = await withTransaction(async (tx) => {
      const existing = await tx.getAll('produk');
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

      return tx.insert('produk', {
        kode_produk: kode,
        nama_produk: String(nama_produk).trim(),
        kategori,
        satuan: String(satuan).trim(),
        berat_gram: parsedBeratGram && parsedBeratGram > 0 ? parsedBeratGram : null,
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
    const { kode_produk, nama_produk, kategori, satuan, berat_gram, harga_jual, stok, gambar_url, status_aktif } = req.body;

    const updated = await withTransaction(async (tx) => {
      const target = await tx.getById('produk', id);
      if (!target) throw new HttpError(404, 'Produk tidak ditemukan.');
      if (kategori && !KATEGORI_POS.includes(kategori)) {
        throw new HttpError(400, 'Kategori produk tidak valid.');
      }

      const nextKode = kode_produk ? String(kode_produk).trim().toUpperCase() : target.kode_produk;
      const existing = await tx.getAll('produk');
      if (existing.some((p) => p.id !== id && String(p.kode_produk).toUpperCase() === nextKode)) {
        throw new HttpError(400, `Kode produk ${nextKode} sudah digunakan.`);
      }

      let nextBeratGram = target.berat_gram ?? null;
      if (berat_gram !== undefined) {
        if (berat_gram === null || String(berat_gram).trim() === '') {
          nextBeratGram = null;
        } else {
          const parsed = Math.round(toNum(berat_gram));
          if (parsed < 0) throw new HttpError(400, 'Berat per satuan tidak boleh negatif.');
          nextBeratGram = parsed > 0 ? parsed : null;
        }
      }

      return tx.updateById('produk', id, {
        kode_produk: nextKode,
        nama_produk: nama_produk !== undefined ? String(nama_produk).trim() : target.nama_produk,
        kategori: kategori || target.kategori,
        satuan: satuan !== undefined ? String(satuan).trim() : target.satuan,
        berat_gram: nextBeratGram,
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
      const target = await tx.getById('produk', id);
      if (!target) throw new HttpError(404, 'Produk tidak ditemukan.');

      const usedInPesanan = await tx.getAll('pesanan_item', { produk_id: id });
      if (usedInPesanan.length > 0) {
        throw new HttpError(
          400,
          `Produk "${target.nama_produk}" sudah tercatat di riwayat pesanan. Nonaktifkan statusnya saja jika tidak dijual lagi.`
        );
      }

      await tx.deleteById('produk', id);
    });

    return res.json({ success: true, message: 'Produk berhasil dihapus.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menghapus produk.');
  }
}
