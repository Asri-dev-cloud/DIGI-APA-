import { withRead, withTransaction } from '../config/basisData.js';
import { handleControllerError, HttpError, toNum } from '../utils/helpers.js';

const TIPE_KONTAK = ['WARGA', 'PEMBELI_LUAR', 'SUPPLIER', 'PENGEPUL_SAMPAH', 'LAINNYA'];

export async function listWarga(req, res) {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const hanyaAktif = req.query.aktif === 'true';
    let rows = await withRead((tx) => tx.getAll('warga', {}, { orderBy: 'kode_warga', orderDir: 'ASC' }));
    if (hanyaAktif) rows = rows.filter((w) => w.status_aktif);
    if (q) {
      rows = rows.filter(
        (w) =>
          String(w.kode_warga || '').toLowerCase().includes(q) ||
          String(w.nama_warga || '').toLowerCase().includes(q) ||
          String(w.alamat_blok || '').toLowerCase().includes(q) ||
          String(w.no_hp || '').includes(q)
      );
    }
    return res.json({ success: true, data: rows });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat data warga.');
  }
}

export async function createWarga(req, res) {
  try {
    const { kode_warga, nama_warga, alamat_blok = '', no_hp = '', status_aktif = true, buat_kontak = true } = req.body;
    if (!nama_warga || !String(nama_warga).trim()) {
      throw new HttpError(400, 'Nama warga wajib diisi.');
    }

    const created = await withTransaction(async (tx) => {
      const existing = await tx.getAll('warga');
      let kode = kode_warga ? String(kode_warga).trim().toUpperCase() : '';
      if (!kode) {
        let maxNum = 0;
        for (const w of existing) {
          const m = String(w.kode_warga || '').match(/^BH-(\d+)$/i);
          if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
        }
        kode = `BH-${String(maxNum + 1).padStart(3, '0')}`;
      }

      if (existing.some((w) => String(w.kode_warga).toUpperCase() === kode)) {
        throw new HttpError(400, `Kode warga ${kode} sudah terdaftar.`);
      }

      const warga = await tx.insert('warga', {
        kode_warga: kode,
        nama_warga: String(nama_warga).trim(),
        alamat_blok: String(alamat_blok).trim(),
        no_hp: String(no_hp).trim(),
        saldo_bank_sampah: 0,
        status_aktif: Boolean(status_aktif),
      });

      if (buat_kontak) {
        await tx.insert('kontak', {
          tipe_kontak: 'WARGA',
          warga_id: warga.id,
          nama: warga.nama_warga,
          no_hp: warga.no_hp,
          alamat: warga.alamat_blok,
          catatan: `Kode Warga ${warga.kode_warga}`,
        });
      }

      return warga;
    });

    return res.status(201).json({ success: true, data: created, message: 'Data warga berhasil ditambahkan.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menambah data warga.');
  }
}

export async function updateWarga(req, res) {
  try {
    const id = Number(req.params.id);
    const { kode_warga, nama_warga, alamat_blok, no_hp, status_aktif } = req.body;

    const updated = await withTransaction(async (tx) => {
      const target = await tx.getById('warga', id);
      if (!target) throw new HttpError(404, 'Data warga tidak ditemukan.');

      const nextKode = kode_warga ? String(kode_warga).trim().toUpperCase() : target.kode_warga;
      const existing = await tx.getAll('warga');
      if (existing.some((w) => w.id !== id && String(w.kode_warga).toUpperCase() === nextKode)) {
        throw new HttpError(400, `Kode warga ${nextKode} sudah digunakan warga lain.`);
      }

      const result = await tx.updateById('warga', id, {
        kode_warga: nextKode,
        nama_warga: nama_warga !== undefined ? String(nama_warga).trim() : target.nama_warga,
        alamat_blok: alamat_blok !== undefined ? String(alamat_blok).trim() : target.alamat_blok,
        no_hp: no_hp !== undefined ? String(no_hp).trim() : target.no_hp,
        status_aktif: status_aktif !== undefined ? Boolean(status_aktif) : Boolean(target.status_aktif),
      });

      // Sinkronkan kontak yang terhubung dengan warga ini
      const linkedContacts = await tx.getAll('kontak', { warga_id: id });
      for (const c of linkedContacts) {
        await tx.updateById('kontak', c.id, {
          nama: result.nama_warga,
          no_hp: result.no_hp,
          alamat: result.alamat_blok,
        });
      }

      return result;
    });

    return res.json({ success: true, data: updated, message: 'Data warga berhasil diperbarui.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memperbarui data warga.');
  }
}

export async function listKontak(req, res) {
  try {
    const tipe = req.query.tipe ? String(req.query.tipe).toUpperCase() : '';
    const q = String(req.query.q || '').trim().toLowerCase();
    let rows = await withRead((tx) => tx.getAll('kontak', {}, { orderBy: 'nama', orderDir: 'ASC' }));
    if (tipe && TIPE_KONTAK.includes(tipe)) {
      rows = rows.filter((c) => c.tipe_kontak === tipe);
    }
    if (q) {
      rows = rows.filter(
        (c) =>
          String(c.nama || '').toLowerCase().includes(q) ||
          String(c.no_hp || '').includes(q) ||
          String(c.alamat || '').toLowerCase().includes(q)
      );
    }
    return res.json({ success: true, data: rows });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat data kontak.');
  }
}

export async function createKontak(req, res) {
  try {
    const { tipe_kontak = 'LAINNYA', warga_id = null, nama, no_hp = '', alamat = '', catatan = '' } = req.body;
    if (!TIPE_KONTAK.includes(tipe_kontak)) {
      throw new HttpError(400, 'Tipe kontak tidak valid.');
    }
    if (!nama || !String(nama).trim()) {
      throw new HttpError(400, 'Nama kontak wajib diisi.');
    }

    const created = await withTransaction(async (tx) => {
      let validWargaId = null;
      if (warga_id) {
        const w = await tx.getById('warga', toNum(warga_id));
        if (!w) throw new HttpError(404, 'Warga terkait tidak ditemukan.');
        validWargaId = w.id;
      }

      return tx.insert('kontak', {
        tipe_kontak,
        warga_id: validWargaId,
        nama: String(nama).trim(),
        no_hp: String(no_hp).trim(),
        alamat: String(alamat).trim(),
        catatan: String(catatan).trim(),
      });
    });

    return res.status(201).json({ success: true, data: created, message: 'Kontak berhasil ditambahkan.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menambah kontak.');
  }
}

export async function updateKontak(req, res) {
  try {
    const id = Number(req.params.id);
    const { tipe_kontak, warga_id, nama, no_hp, alamat, catatan } = req.body;

    const updated = await withTransaction(async (tx) => {
      const target = await tx.getById('kontak', id);
      if (!target) throw new HttpError(404, 'Kontak tidak ditemukan.');

      if (tipe_kontak && !TIPE_KONTAK.includes(tipe_kontak)) {
        throw new HttpError(400, 'Tipe kontak tidak valid.');
      }

      return tx.updateById('kontak', id, {
        tipe_kontak: tipe_kontak || target.tipe_kontak,
        warga_id: warga_id !== undefined ? (warga_id ? Number(warga_id) : null) : target.warga_id,
        nama: nama !== undefined ? String(nama).trim() : target.nama,
        no_hp: no_hp !== undefined ? String(no_hp).trim() : target.no_hp,
        alamat: alamat !== undefined ? String(alamat).trim() : target.alamat,
        catatan: catatan !== undefined ? String(catatan).trim() : target.catatan,
      });
    });

    return res.json({ success: true, data: updated, message: 'Kontak berhasil diperbarui.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memperbarui kontak.');
  }
}

export async function deleteKontak(req, res) {
  try {
    const id = Number(req.params.id);
    await withTransaction(async (tx) => {
      const hp = await tx.getAll('kas_hutang_piutang', { kontak_id: id });
      if (hp.length > 0) {
        throw new HttpError(400, 'Kontak tidak dapat dihapus karena memiliki riwayat hutang/piutang.');
      }
      const deleted = await tx.deleteById('kontak', id);
      if (!deleted) throw new HttpError(404, 'Kontak tidak ditemukan.');
    });
    return res.json({ success: true, message: 'Kontak berhasil dihapus.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menghapus kontak.');
  }
}
