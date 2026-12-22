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

const KATEGORI_UTAMA = ['Plastik', 'Kertas', 'Logam', 'Kaca', 'Lain-lain'];

// ============================================================================
// 1. MASTER KATEGORI & HARGA SAMPAH (bs_kategori_sampah)
// ============================================================================
export async function listKategoriSampah(req, res) {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const kategori = req.query.kategori_utama || '';
    const hanyaAktif = req.query.aktif === 'true';

    let rows = await withRead((tx) => tx.getAll('jenis_sampah', {}, { orderBy: 'id', orderDir: 'ASC' }));
    if (hanyaAktif) rows = rows.filter((r) => r.status_aktif);
    if (kategori) rows = rows.filter((r) => r.kategori_utama === kategori);
    if (q) {
      rows = rows.filter(
        (r) =>
          String(r.kode || '').toLowerCase().includes(q) ||
          String(r.nama_item || '').toLowerCase().includes(q)
      );
    }
    return res.json({ success: true, data: rows });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat daftar harga sampah.');
  }
}

export async function createKategoriSampah(req, res) {
  try {
    const {
      kode,
      nama_item,
      kategori_utama = 'Plastik',
      satuan = 'kg',
      harga_warga = 0,
      harga_pengepul = 0,
      panduan_pilah = '',
      status_aktif = true,
    } = req.body;

    if (!kode || !nama_item) {
      throw new HttpError(400, 'Kode dan nama item sampah wajib diisi.');
    }
    if (!KATEGORI_UTAMA.includes(kategori_utama)) {
      throw new HttpError(400, 'Kategori utama sampah tidak valid.');
    }
    if (!['kg', 'liter', 'pcs'].includes(satuan)) {
      throw new HttpError(400, 'Satuan harus kg, liter, atau pcs.');
    }

    const cleanKode = String(kode).trim().toUpperCase();
    const isB3 = cleanKode === 'B3-ELEKTRONIK';

    const created = await withTransaction(async (tx) => {
      const existing = await tx.getAll('jenis_sampah');
      if (existing.some((k) => String(k.kode).toUpperCase() === cleanKode)) {
        throw new HttpError(400, `Kode sampah ${cleanKode} sudah terdaftar.`);
      }

      return tx.insert('jenis_sampah', {
        kode: cleanKode,
        nama_item: String(nama_item).trim(),
        kategori_utama,
        satuan,
        harga_warga: isB3 ? 0 : Math.max(0, Math.round(toNum(harga_warga))),
        harga_pengepul: isB3 ? 0 : Math.max(0, Math.round(toNum(harga_pengepul))),
        panduan_pilah: String(panduan_pilah || '').trim(),
        status_aktif: Boolean(status_aktif),
      });
    });

    return res.status(201).json({ success: true, data: created, message: 'Item sampah berhasil ditambahkan.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menambah item sampah.');
  }
}

export async function updateKategoriSampah(req, res) {
  try {
    const id = Number(req.params.id);
    const { nama_item, kategori_utama, satuan, harga_warga, harga_pengepul, panduan_pilah, status_aktif } = req.body;

    const updated = await withTransaction(async (tx) => {
      const target = await tx.getById('jenis_sampah', id);
      if (!target) throw new HttpError(404, 'Kategori sampah tidak ditemukan.');

      const isB3 = String(target.kode).toUpperCase() === 'B3-ELEKTRONIK';
      return tx.updateById('jenis_sampah', id, {
        nama_item: nama_item !== undefined ? String(nama_item).trim() : target.nama_item,
        kategori_utama: kategori_utama && KATEGORI_UTAMA.includes(kategori_utama) ? kategori_utama : target.kategori_utama,
        satuan: satuan && ['kg', 'liter', 'pcs'].includes(satuan) ? satuan : target.satuan,
        harga_warga: isB3 ? 0 : (harga_warga !== undefined ? Math.max(0, Math.round(toNum(harga_warga))) : target.harga_warga),
        harga_pengepul: isB3 ? 0 : (harga_pengepul !== undefined ? Math.max(0, Math.round(toNum(harga_pengepul))) : target.harga_pengepul),
        panduan_pilah: panduan_pilah !== undefined ? String(panduan_pilah).trim() : target.panduan_pilah,
        status_aktif: status_aktif !== undefined ? Boolean(status_aktif) : Boolean(target.status_aktif),
      });
    });

    return res.json({ success: true, data: updated, message: 'Harga/item sampah berhasil diperbarui.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memperbarui item sampah.');
  }
}

export async function deleteKategoriSampah(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) throw new HttpError(400, 'ID item sampah tidak valid.');

    await withTransaction(async (tx) => {
      const target = await tx.getById('jenis_sampah', id);
      if (!target) throw new HttpError(404, 'Item sampah tidak ditemukan.');

      const usedInSetoran = await tx.getAll('setoran_item', { kategori_id: id });
      if (usedInSetoran.length > 0) {
        throw new HttpError(
          400,
          `Item "${target.nama_item}" sudah pernah tercatat di setoran sampah. Nonaktifkan saja statusnya jika tidak digunakan lagi.`
        );
      }

      await tx.deleteById('jenis_sampah', id);
    });

    return res.json({ success: true, message: 'Item sampah berhasil dihapus.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menghapus item sampah.');
  }
}

// ============================================================================
// 2. SETORAN SAMPAH WARGA (bs_setoran & bs_setoran_detail)
// ============================================================================
export async function listSetoran(req, res) {
  try {
    const { warga_id, start, end } = req.query;
    const data = await withRead(async (tx) => {
      const [setoran, details, warga] = await Promise.all([
        tx.getAll('setoran_sampah', {}, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('setoran_item'),
        tx.getAll('warga'),
      ]);
      const wargaMap = new Map(warga.map((w) => [w.id, w]));
      const detailMap = new Map();
      for (const d of details) {
        if (!detailMap.has(d.setoran_id)) detailMap.set(d.setoran_id, []);
        detailMap.get(d.setoran_id).push(d);
      }

      let rows = setoran.map((s) => ({
        ...s,
        kode_warga: wargaMap.get(s.warga_id)?.kode_warga || '-',
        nama_warga: wargaMap.get(s.warga_id)?.nama_warga || '-',
        alamat_blok: wargaMap.get(s.warga_id)?.alamat_blok || '-',
        items: detailMap.get(s.id) || [],
      }));

      if (warga_id) rows = rows.filter((r) => r.warga_id === Number(warga_id));
      if (start) rows = rows.filter((r) => String(r.tanggal).slice(0, 10) >= start);
      if (end) rows = rows.filter((r) => String(r.tanggal).slice(0, 10) <= end);
      return rows;
    });
    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat riwayat setoran sampah.');
  }
}

export async function createSetoran(req, res) {
  try {
    const { warga_id, tanggal = todayDate(), catatan = '', items = [], akun_kas_id } = req.body;
    if (!warga_id) throw new HttpError(400, 'Pilih warga penyetor.');
    if (!Array.isArray(items) || items.length === 0) {
      throw new HttpError(400, 'Minimal harus ada 1 item sampah yang disetor.');
    }

    const result = await withTransaction(async (tx) => {
      const warga = await tx.getById('warga', Number(warga_id));
      if (!warga) throw new HttpError(404, 'Data warga tidak ditemukan.');

      let akunKas = null;
      if (akun_kas_id) {
        akunKas = await tx.getById('dompet', Number(akun_kas_id));
        assertAkunUnitUsaha(akunKas, 'BANK_SAMPAH', 'setoran Bank Sampah');
      } else {
        const allAkun = await tx.getAll('dompet', {}, { orderBy: 'id', orderDir: 'ASC' });
        akunKas = allAkun.find(
          (a) => a.unit_usaha === 'BANK_SAMPAH' || /sampah/i.test(String(a.nama_akun || ''))
        ) || null;
      }

      let totalBerat = 0;
      let totalNominalWarga = 0;
      const preparedDetails = [];

      for (const it of items) {
        const kategoriId = Number(it.kategori_id);
        const beratQty = toNum(it.berat_qty);
        if (!kategoriId || beratQty <= 0) {
          throw new HttpError(400, 'Item setoran tidak valid (berat/qty harus > 0).');
        }
        const kat = await tx.getById('jenis_sampah', kategoriId);
        if (!kat) throw new HttpError(404, `Kategori sampah ID ${kategoriId} tidak ditemukan.`);

        // Logika Khusus B3-ELEKTRONIK: wajib Rp 0 (Donasi)
        const isB3 = String(kat.kode).toUpperCase() === 'B3-ELEKTRONIK';
        const hargaWarga = isB3 ? 0 : Math.round(toNum(kat.harga_warga));
        const hargaPengepul = isB3 ? 0 : Math.round(toNum(kat.harga_pengepul));
        const subtotalWarga = isB3 ? 0 : Math.round(beratQty * hargaWarga);

        totalBerat = Number((totalBerat + beratQty).toFixed(3));
        totalNominalWarga += subtotalWarga;

        preparedDetails.push({
          kategori_id: kat.id,
          kode_snapshot: kat.kode,
          nama_item_snapshot: kat.nama_item,
          satuan_snapshot: kat.satuan,
          berat_qty: beratQty,
          harga_warga_snapshot: hargaWarga,
          harga_pengepul_snapshot: hargaPengepul,
          subtotal_warga: subtotalWarga,
        });
      }

      const tglStr = String(tanggal).slice(0, 10) || todayDate();
      const no_nota = await generateDocNo(tx, 'setoran_sampah', 'no_nota', 'STR', tglStr);

      const setoran = await tx.insert('setoran_sampah', {
        no_nota,
        warga_id: warga.id,
        tanggal: tglStr,
        total_berat: totalBerat,
        total_nominal_warga: totalNominalWarga,
        catatan: String(catatan || ''),
        user_id: req.user.id,
      });

      const savedDetails = [];
      for (const det of preparedDetails) {
        const d = await tx.insert('setoran_item', {
          setoran_id: setoran.id,
          ...det,
        });
        savedDetails.push(d);
      }

      const saldoSebelum = toNum(warga.saldo_bank_sampah);
      const saldoSesudah = saldoSebelum + totalNominalWarga;

      await tx.updateById('warga', warga.id, { saldo_bank_sampah: saldoSesudah });

      await tx.insert('mutasi_sampah', {
        warga_id: warga.id,
        jenis: 'KREDIT',
        nominal: totalNominalWarga,
        saldo_sebelum: saldoSebelum,
        saldo_sesudah: saldoSesudah,
        referensi_tipe: 'SETORAN',
        referensi_id: setoran.id,
        keterangan: `Setoran Sampah ${no_nota} (${totalBerat} kg/L)`,
        user_id: req.user.id,
      });

      // Catat sebagai KAS MASUK di dompet Bank Sampah (transaksi_kas)
      if (totalNominalWarga > 0 && akunKas) {
        await recordKasTransaction(tx, {
          tanggal: tglStr,
          jenis: 'MASUK',
          akun_id: akunKas.id,
          kategori_kas: 'Setoran Bank Sampah Warga',
          sumber_modul: 'BANK_SAMPAH',
          referensi_id: setoran.id,
          nominal: totalNominalWarga,
          keterangan: `Setoran Sampah ${warga.kode_warga} (${warga.nama_warga}) - ${no_nota}`,
          user_id: req.user.id,
        });
      }

      return {
        ...setoran,
        kode_warga: warga.kode_warga,
        nama_warga: warga.nama_warga,
        saldo_warga_terbaru: saldoSesudah,
        akun_kas_id: akunKas?.id || null,
        nama_akun_kas: akunKas?.nama_akun || null,
        items: savedDetails,
      };
    });

    return res.status(201).json({ success: true, data: result, message: 'Setoran sampah berhasil dicatat ke tabungan warga.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mencatat setoran sampah.');
  }
}

// ============================================================================
// 3. PEMBAGIAN & RESET SALDO AKHIR TAHUN
// ============================================================================
export async function bagiSaldoAkhirTahun(req, res) {
  try {
    const {
      excluded_warga_ids = [],
      tanggal = todayDate(),
      keterangan = '',
    } = req.body || {};

    const excludedSet = new Set(
      (Array.isArray(excluded_warga_ids) ? excluded_warga_ids : [])
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0)
    );

    const result = await withTransaction(async (tx) => {
      const [allWarga, allAkun] = await Promise.all([
        tx.getAll('warga', {}, { orderBy: 'id', orderDir: 'ASC' }),
        tx.getAll('dompet', {}, { orderBy: 'id', orderDir: 'ASC' }),
      ]);

      const wargaBersaldo = allWarga.filter(
        (w) => w.aktif !== false && toNum(w.saldo_bank_sampah) > 0
      );
      const targetWarga = wargaBersaldo.filter((w) => !excludedSet.has(Number(w.id)));
      const excludedCount = wargaBersaldo.length - targetWarga.length;

      if (targetWarga.length === 0) {
        throw new HttpError(
          400,
          'Tidak ada saldo warga yang akan dihapus (semua saldo Rp 0 atau dikecualikan).'
        );
      }

      const totalNominal = targetWarga.reduce(
        (sum, w) => sum + toNum(w.saldo_bank_sampah),
        0
      );
      const tglStr = String(tanggal).slice(0, 10) || todayDate();
      const ketNote = String(keterangan || '').trim();

      for (const w of targetWarga) {
        const saldoSebelum = toNum(w.saldo_bank_sampah);
        await tx.updateById('warga', w.id, { saldo_bank_sampah: 0 });
        await tx.insert('mutasi_sampah', {
          warga_id: w.id,
          jenis: 'DEBIT',
          nominal: saldoSebelum,
          saldo_sebelum: saldoSebelum,
          saldo_sesudah: 0,
          referensi_tipe: 'PEMBAGIAN_AKHIR_TAHUN',
          referensi_id: null,
          keterangan: ketNote || 'Pembagian & hapus saldo akhir tahun',
          user_id: req.user.id,
        });
      }

      const bankSampahAkuns = allAkun.filter(
        (a) =>
          a.unit_usaha === 'BANK_SAMPAH' ||
          /sampah/i.test(String(a.nama_akun || ''))
      );
      const akunRef =
        bankSampahAkuns.find((a) => toNum(a.saldo_saat_ini) >= totalNominal) ||
        bankSampahAkuns[0] ||
        allAkun[0] ||
        null;

      // Kurangi saldo dompet Bank Sampah secara aman (tanpa error jika saldo dompet tidak sinkron)
      let sisaPotong = totalNominal;
      for (const ak of bankSampahAkuns) {
        if (sisaPotong <= 0) break;
        const saldoAk = toNum(ak.saldo_saat_ini);
        if (saldoAk > 0) {
          const potong = Math.min(saldoAk, sisaPotong);
          await tx.increment('dompet', ak.id, 'saldo_saat_ini', -potong);
          sisaPotong -= potong;
        }
      }

      if (akunRef && totalNominal > 0) {
        const infoKecuali =
          excludedCount > 0 ? `, ${excludedCount} warga dikecualikan` : '';
        const no_transaksi = await generateDocNo(
          tx,
          'transaksi_kas',
          'no_transaksi',
          'KAS',
          tglStr
        );
        await tx.insert('transaksi_kas', {
          no_transaksi,
          tanggal: tglStr,
          jenis: 'KELUAR',
          akun_id: Number(akunRef.id),
          akun_tujuan_id: null,
          kategori_kas: 'Pembagian Saldo Tabungan Warga',
          unit_usaha: 'BANK_SAMPAH',
          sumber_modul: 'BANK_SAMPAH',
          referensi_id: null,
          nominal: totalNominal,
          keterangan: ketNote
            ? `${ketNote} (${targetWarga.length} warga${infoKecuali})`
            : `Pembagian & hapus saldo akhir tahun (${targetWarga.length} warga${infoKecuali})`,
          user_id: req.user.id,
        });
      }

      return {
        tanggal: tglStr,
        total_nominal: totalNominal,
        jumlah_warga_dibagikan: targetWarga.length,
        jumlah_warga_dikecualikan: excludedCount,
      };
    });

    return res.status(200).json({
      success: true,
      data: result,
      message: `Saldo ${result.jumlah_warga_dibagikan} warga (Rp ${result.total_nominal.toLocaleString('id-ID')}) berhasil dibagikan ke Kas Keluar & di-nol-kan.`,
    });
  } catch (err) {
    return handleControllerError(
      res,
      err,
      'Gagal memproses pembagian saldo akhir tahun.'
    );
  }
}

// ============================================================================
// 4. PENJUALAN SAMPAH KE PENGEPUL (bs_jual_pengepul)
// ============================================================================
export async function listJualPengepul(_req, res) {
  try {
    const data = await withRead(async (tx) => {
      const [rows, akun] = await Promise.all([
        tx.getAll('jual_sampah', {}, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('dompet'),
      ]);
      const akunMap = new Map(akun.map((a) => [a.id, a.nama_akun]));
      return rows.map((r) => ({ ...r, nama_akun: akunMap.get(r.akun_kas_id) || '-' }));
    });
    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat riwayat penjualan ke pengepul.');
  }
}

export async function createJualPengepul(req, res) {
  try {
    const {
      tanggal = todayDate(),
      kontak_id = null,
      nama_pengepul = 'Bank Sampah Bersinar',
      total_berat = 0,
      total_nominal,
      akun_kas_id = null,
      rincian_item = [],
      keterangan = '',
    } = req.body;

    const nominal = toNum(total_nominal);
    if (nominal <= 0) {
      throw new HttpError(400, 'Harga/saldo diterima dari Bank Sampah Bersinar (> 0) wajib diisi.');
    }

    const created = await withTransaction(async (tx) => {
      let resolvedAkunId = akun_kas_id ? Number(akun_kas_id) : null;
      if (resolvedAkunId) {
        const akunKas = await tx.getById('dompet', resolvedAkunId);
        assertAkunUnitUsaha(akunKas, 'BANK_SAMPAH', 'penjualan sampah ke Bank Sampah Bersinar');
      } else {
        const allAkun = await tx.getAll('dompet', {}, { orderBy: 'id', orderDir: 'ASC' });
        const defaultBs = allAkun.find(
          (a) => a.unit_usaha === 'BANK_SAMPAH' || /sampah/i.test(String(a.nama_akun || ''))
        );
        if (!defaultBs) {
          throw new HttpError(400, 'Belum ada dompet Bank Sampah.');
        }
        resolvedAkunId = defaultBs.id;
      }

      let resolvedNama = String(nama_pengepul || 'Bank Sampah Bersinar').trim() || 'Bank Sampah Bersinar';
      let resolvedKontakId = kontak_id ? Number(kontak_id) : null;
      if (resolvedKontakId) {
        const k = await tx.getById('kontak', resolvedKontakId);
        if (k && !nama_pengepul) resolvedNama = k.nama;
      }

      const tglStr = String(tanggal).slice(0, 10) || todayDate();
      const no_transaksi = await generateDocNo(tx, 'jual_sampah', 'no_transaksi', 'JLP', tglStr);

      // Pencatatan saja — tidak menambah saldo dompet agar tidak double-count dengan setoran warga
      const jual = await tx.insert('jual_sampah', {
        no_transaksi,
        tanggal: tglStr,
        kontak_id: resolvedKontakId,
        nama_pengepul: resolvedNama,
        total_berat: toNum(total_berat),
        total_nominal: nominal,
        akun_kas_id: resolvedAkunId,
        rincian_item: Array.isArray(rincian_item) ? rincian_item : [],
        keterangan: String(keterangan || ''),
        user_id: req.user.id,
      });

      return jual;
    });

    return res.status(201).json({ success: true, data: created, message: 'Catatan penjualan ke Bank Sampah Bersinar berhasil disimpan.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mencatat penjualan ke Bank Sampah Bersinar.');
  }
}

// ============================================================================
// 5. PORTAL CEK TABUNGAN WARGA (PUBLIK)
// ============================================================================
export async function cekTabunganPublik(req, res) {
  try {
    const { kode_warga, last4_hp } = req.body;
    const kode = String(kode_warga || '').trim().toUpperCase();
    const hp4 = String(last4_hp || '').trim();

    if (!kode || hp4.length !== 4) {
      throw new HttpError(400, 'Masukkan Kode Warga dan 4 digit terakhir nomor HP.');
    }

    const result = await withRead(async (tx) => {
      const wargaList = await tx.getAll('warga');
      const warga = wargaList.find((w) => String(w.kode_warga || '').toUpperCase() === kode);
      if (!warga) {
        throw new HttpError(404, 'Kode Warga tidak ditemukan.');
      }

      const cleanHp = String(warga.no_hp || '').replace(/\D/g, '');
      if (cleanHp.length < 4 || cleanHp.slice(-4) !== hp4) {
        throw new HttpError(401, 'Verifikasi 4 digit terakhir nomor HP tidak cocok.');
      }

      const [setoran, details, penarikan, hargaSampah] = await Promise.all([
        tx.getAll('setoran_sampah', { warga_id: warga.id }, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('setoran_item'),
        tx.getAll('tarik_sampah', { warga_id: warga.id }, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('jenis_sampah', {}, { orderBy: 'id', orderDir: 'ASC' }),
      ]);

      const detailMap = new Map();
      for (const d of details) {
        if (!detailMap.has(d.setoran_id)) detailMap.set(d.setoran_id, []);
        detailMap.get(d.setoran_id).push(d);
      }

      const totalBeratDisetor = setoran.reduce((s, st) => s + toNum(st.total_berat), 0);

      return {
        warga: {
          kode_warga: warga.kode_warga,
          nama_warga: warga.nama_warga,
          alamat_blok: warga.alamat_blok,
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
          nominal_tarik: p.nominal_tarik,
        })),
        daftar_harga_sampah: hargaSampah.filter((h) => h.status_aktif),
      };
    });

    return res.json({ success: true, data: result });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mengecek tabungan warga.');
  }
}
