import ExcelJS from 'exceljs';
import { withRead, withTransaction } from '../config/basisData.js';
import {
  assertAkunUnitUsaha,
  currentPeriod,
  handleControllerError,
  HttpError,
  inferAkunUnitUsaha,
  inferTxUnitUsaha,
  isDefaultAkun,
  recordKasTransaction,
  todayDate,
  toNum,
  VALID_UNIT_USAHA,
} from '../utils/helpers.js';

// ============================================================================
// 1. DASHBOARD TERPADU
// ============================================================================
export async function getDashboardSummary(req, res) {
  try {
    const today = todayDate();
    const period = currentPeriod();

    const data = await withRead(async (tx) => {
      const [akun, transaksi, pesanan, warga, hutangPiutang] = await Promise.all([
        tx.getAll('dompet', {}, { orderBy: 'id', orderDir: 'ASC' }),
        tx.getAll('transaksi_kas', {}, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('pesanan', {}, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('warga'),
        tx.getAll('hutang_piutang'),
      ]);

      const normalizedAkun = akun.map((a) => ({ ...a, unit_usaha: inferAkunUnitUsaha(a) }));
      const akunObjMap = new Map(normalizedAkun.map((a) => [Number(a.id), a]));
      const totalSaldoKas = normalizedAkun.reduce((s, a) => s + toNum(a.saldo_saat_ini), 0);

      const pesananBelumLunas = pesanan.filter(
        (p) => p.status_pesanan !== 'DIBATALKAN' && p.status_bayar !== 'SUDAH_BAYAR' && toNum(p.sisa_tagihan) > 0
      );
      const totalPiutangPesanan = pesananBelumLunas.reduce((s, p) => s + toNum(p.sisa_tagihan), 0);

      const posHariIni = pesanan.filter(
        (p) => p.status_pesanan !== 'DIBATALKAN' && String(p.tanggal_pesan || '').slice(0, 10) === today
      );
      const omzetPosHariIni = posHariIni.reduce((s, p) => s + toNum(p.total_nominal), 0);

      const wargaAktif = warga.filter((w) => w.status_aktif);
      const totalTabunganWarga = warga.reduce((s, w) => s + toNum(w.saldo_bank_sampah), 0);

      // Ringkasan bulan berjalan
      const txBulanIni = transaksi.filter((t) => String(t.tanggal || '').slice(0, 7) === period);
      const masukBulanIni = txBulanIni.filter((t) => t.jenis === 'MASUK').reduce((s, t) => s + toNum(t.nominal), 0);
      const keluarBulanIni = txBulanIni.filter((t) => t.jenis === 'KELUAR').reduce((s, t) => s + toNum(t.nominal), 0);

      const martTxBulanIni = txBulanIni.filter((t) => inferTxUnitUsaha(t, akunObjMap) === 'MART');
      const bsTxBulanIni = txBulanIni.filter((t) => inferTxUnitUsaha(t, akunObjMap) === 'BANK_SAMPAH');
      const ringkasanUnit = {
        mart: {
          saldo: normalizedAkun.filter((a) => a.unit_usaha === 'MART').reduce((s, a) => s + toNum(a.saldo_saat_ini), 0),
          masuk_bulan_ini: martTxBulanIni.filter((t) => t.jenis === 'MASUK').reduce((s, t) => s + toNum(t.nominal), 0),
          keluar_bulan_ini: martTxBulanIni.filter((t) => t.jenis === 'KELUAR').reduce((s, t) => s + toNum(t.nominal), 0),
        },
        bank_sampah: {
          saldo: normalizedAkun.filter((a) => a.unit_usaha === 'BANK_SAMPAH').reduce((s, a) => s + toNum(a.saldo_saat_ini), 0),
          masuk_bulan_ini: bsTxBulanIni.filter((t) => t.jenis === 'MASUK').reduce((s, t) => s + toNum(t.nominal), 0),
          keluar_bulan_ini: bsTxBulanIni.filter((t) => t.jenis === 'KELUAR').reduce((s, t) => s + toNum(t.nominal), 0),
        },
      };

      // Grafik 7 hari terakhir & bulan berjalan (semua, Buruan Sae / MART, Bank Sampah)
      const buildRangeSeries = (daysCount) => {
        const all = [];
        const mart = [];
        const sampah = [];
        for (let i = daysCount - 1; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
          const dayTx = transaksi.filter((t) => String(t.tanggal || '').slice(0, 10) === ymd);
          const dayMartTx = dayTx.filter((t) => inferTxUnitUsaha(t, akunObjMap) === 'MART');
          const daySampahTx = dayTx.filter((t) => inferTxUnitUsaha(t, akunObjMap) === 'BANK_SAMPAH');
          const sum = (list, jenis) =>
            list.filter((t) => t.jenis === jenis).reduce((s, t) => s + toNum(t.nominal), 0);
          all.push({ tanggal: ymd, label, masuk: sum(dayTx, 'MASUK'), keluar: sum(dayTx, 'KELUAR') });
          mart.push({ tanggal: ymd, label, masuk: sum(dayMartTx, 'MASUK'), keluar: sum(dayMartTx, 'KELUAR') });
          sampah.push({ tanggal: ymd, label, masuk: sum(daySampahTx, 'MASUK'), keluar: sum(daySampahTx, 'KELUAR') });
        }
        return { all, mart, sampah };
      };

      const series7 = buildRangeSeries(7);
      const dayOfMonth = new Date().getDate();
      const seriesBulan = buildRangeSeries(Math.max(dayOfMonth, 7));
      const chart7Hari = series7.all;
      const chart7HariMart = series7.mart;
      const chart7HariSampah = series7.sampah;

      const akunMap = new Map(akun.map((a) => [a.id, a.nama_akun]));
      const transaksiTerbaru = transaksi.slice(0, 8).map((t) => ({
        ...t,
        nama_akun: akunMap.get(t.akun_id) || '-',
        nama_akun_tujuan: t.akun_tujuan_id ? akunMap.get(t.akun_tujuan_id) || '-' : null,
      }));

      const totalHutang = hutangPiutang
        .filter((h) => h.jenis === 'HUTANG' && h.status !== 'LUNAS')
        .reduce((s, h) => s + toNum(h.sisa_nominal), 0);
      const totalPiutang = hutangPiutang
        .filter((h) => h.jenis === 'PIUTANG' && h.status !== 'LUNAS')
        .reduce((s, h) => s + toNum(h.sisa_nominal), 0);

      return {
        ringkasan: {
          total_saldo_kas: totalSaldoKas,
          jumlah_pesanan_belum_lunas: pesananBelumLunas.length,
          total_tagihan_pesanan: totalPiutangPesanan,
          omzet_pos_hari_ini: omzetPosHariIni,
          jumlah_transaksi_pos_hari_ini: posHariIni.length,
          total_tabungan_warga: totalTabunganWarga,
          jumlah_warga_aktif: wargaAktif.length,
          masuk_bulan_ini: masukBulanIni,
          keluar_bulan_ini: keluarBulanIni,
          total_hutang: totalHutang,
          total_piutang: totalPiutang,
        },
        ringkasan_unit: ringkasanUnit,
        akun: normalizedAkun,
        chart_7_hari: chart7Hari,
        chart_7_hari_mart: chart7HariMart,
        chart_7_hari_sampah: chart7HariSampah,
        chart_bulan_ini: seriesBulan,
        transaksi_terbaru: transaksiTerbaru,
        pesanan_belum_lunas: pesananBelumLunas.slice(0, 5),
      };
    });

    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat ringkasan dashboard.');
  }
}

// ============================================================================
// 2. DOMPET & REKENING (kas_akun)
// ============================================================================
export async function listAkun(_req, res) {
  try {
    const rows = await withRead((tx) => tx.getAll('dompet', {}, { orderBy: 'id', orderDir: 'ASC' }));
    const data = rows.map((a) => ({
      ...a,
      unit_usaha: inferAkunUnitUsaha(a),
      is_default: isDefaultAkun(a),
    }));
    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat daftar dompet/rekening.');
  }
}

export async function createAkun(req, res) {
  try {
    const { nama_akun, jenis = 'TUNAI', unit_usaha = 'MART', nomor_rekening = '-', saldo_saat_ini = 0 } = req.body;
    if (!nama_akun || !String(nama_akun).trim()) {
      throw new HttpError(400, 'Nama dompet/rekening wajib diisi.');
    }
    if (!['TUNAI', 'BANK', 'EWALLET'].includes(jenis)) {
      throw new HttpError(400, 'Jenis akun harus TUNAI, BANK, atau EWALLET.');
    }
    const cleanUnit = String(unit_usaha || 'MART').toUpperCase();
    if (!VALID_UNIT_USAHA.includes(cleanUnit)) {
      throw new HttpError(400, 'Unit usaha dompet harus MART atau BANK_SAMPAH.');
    }
    const created = await withTransaction((tx) =>
      tx.insert('dompet', {
        nama_akun: String(nama_akun).trim(),
        jenis,
        unit_usaha: cleanUnit,
        nomor_rekening: String(nomor_rekening || '-').trim(),
        saldo_saat_ini: toNum(saldo_saat_ini),
        is_default: false,
      })
    );
    return res.status(201).json({ success: true, data: created, message: 'Dompet/rekening berhasil ditambahkan.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menambah dompet/rekening.');
  }
}

export async function updateAkun(req, res) {
  try {
    const id = Number(req.params.id);
    const { nama_akun, jenis, unit_usaha, nomor_rekening } = req.body;
    const updated = await withTransaction(async (tx) => {
      const target = await tx.getById('dompet', id);
      if (!target) throw new HttpError(404, 'Dompet/rekening tidak ditemukan.');
      if (isDefaultAkun(target)) {
        throw new HttpError(400, `Dompet utama "${target.nama_akun}" adalah dompet bawaan sistem dan tidak dapat dihapus.`);
      }
      if (jenis && !['TUNAI', 'BANK', 'EWALLET'].includes(jenis)) {
        throw new HttpError(400, 'Jenis akun tidak valid.');
      }
      const nextUnit = unit_usaha ? String(unit_usaha).toUpperCase() : inferAkunUnitUsaha(target);
      if (!VALID_UNIT_USAHA.includes(nextUnit)) {
        throw new HttpError(400, 'Unit usaha dompet harus MART atau BANK_SAMPAH.');
      }
      return tx.updateById('dompet', id, {
        nama_akun: nama_akun !== undefined ? String(nama_akun).trim() : target.nama_akun,
        jenis: jenis || target.jenis,
        unit_usaha: nextUnit,
        nomor_rekening: nomor_rekening !== undefined ? String(nomor_rekening).trim() : target.nomor_rekening,
      });
    });
    return res.json({ success: true, data: updated, message: 'Dompet/rekening berhasil diperbarui.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memperbarui dompet/rekening.');
  }
}

export async function deleteAkun(req, res) {
  try {
    const id = Number(req.params.id);
    await withTransaction(async (tx) => {
      const target = await tx.getById('dompet', id);
      if (!target) throw new HttpError(404, 'Dompet/rekening tidak ditemukan.');
      if (isDefaultAkun(target)) {
        throw new HttpError(400, `Dompet utama "${target.nama_akun}" adalah dompet bawaan sistem dan tidak dapat dihapus.`);
      }

      const [txList, pesananList] = await Promise.all([
        tx.getAll('transaksi_kas'),
        tx.getAll('pesanan'),
      ]);

      const usedInTx = txList.some((t) => Number(t.akun_id) === id || Number(t.akun_tujuan_id) === id);
      const usedInPesanan = pesananList.some((p) => Number(p.akun_kas_id) === id);
      if (usedInTx || usedInPesanan) {
        throw new HttpError(400, 'Dompet sudah memiliki riwayat transaksi atau pesanan sehingga tidak dapat dihapus.');
      }

      await tx.deleteById('dompet', id);
    });

    return res.json({ success: true, message: 'Dompet/rekening berhasil dihapus.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal menghapus dompet/rekening.');
  }
}

export async function transferAntarAkun(req, res) {
  try {
    const { tanggal = todayDate(), akun_asal_id, akun_tujuan_id, nominal, keterangan = '' } = req.body;
    const result = await withTransaction((tx) =>
      recordKasTransaction(tx, {
        tanggal,
        jenis: 'TRANSFER',
        akun_id: akun_asal_id,
        akun_tujuan_id,
        kategori_kas: 'Transfer Antar Dompet',
        sumber_modul: 'MANUAL',
        nominal,
        keterangan: keterangan || 'Transfer internal antar dompet/rekening',
        user_id: req.user.id,
      })
    );
    return res.status(201).json({ success: true, data: result, message: 'Transfer antar dompet berhasil dicatat.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal melakukan transfer antar dompet.');
  }
}

// ============================================================================
// 3. TRANSAKSI KAS MASUK / KELUAR (kas_transaksi)
// ============================================================================
export async function listTransaksi(req, res) {
  try {
    const { start, end, jenis, akun_id, sumber_modul, unit_usaha, q } = req.query;
    const data = await withRead(async (tx) => {
      const [rows, akun, users] = await Promise.all([
        tx.getAll('transaksi_kas', {}, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('dompet'),
        tx.getAll('akun'),
      ]);
      const akunObjMap = new Map(akun.map((a) => [Number(a.id), a]));
      const akunMap = new Map(akun.map((a) => [a.id, a.nama_akun]));
      const userMap = new Map(users.map((u) => [u.id, u.nama]));

      let filtered = rows.map((r) => ({
        ...r,
        unit_usaha: inferTxUnitUsaha(r, akunObjMap),
      }));
      if (start) filtered = filtered.filter((r) => String(r.tanggal).slice(0, 10) >= start);
      if (end) filtered = filtered.filter((r) => String(r.tanggal).slice(0, 10) <= end);
      if (jenis) filtered = filtered.filter((r) => r.jenis === jenis);
      if (unit_usaha) {
        const uFilter = String(unit_usaha).toUpperCase();
        filtered = filtered.filter((r) => r.unit_usaha === uFilter);
      }
      if (akun_id) {
        const aid = Number(akun_id);
        filtered = filtered.filter((r) => r.akun_id === aid || r.akun_tujuan_id === aid);
      }
      if (sumber_modul) filtered = filtered.filter((r) => r.sumber_modul === sumber_modul);
      if (q) {
        const kw = String(q).toLowerCase();
        filtered = filtered.filter(
          (r) =>
            String(r.no_transaksi || '').toLowerCase().includes(kw) ||
            String(r.kategori_kas || '').toLowerCase().includes(kw) ||
            String(r.keterangan || '').toLowerCase().includes(kw)
        );
      }

      return filtered.map((r) => ({
        ...r,
        nama_akun: akunMap.get(r.akun_id) || '-',
        nama_akun_tujuan: r.akun_tujuan_id ? akunMap.get(r.akun_tujuan_id) || '-' : null,
        nama_user: userMap.get(r.user_id) || 'Sistem',
      }));
    });
    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat transaksi kas.');
  }
}

export async function createTransaksi(req, res) {
  try {
    const { tanggal = todayDate(), jenis, akun_id, akun_tujuan_id, kategori_kas, unit_usaha, nominal, keterangan = '' } = req.body;
    if (!kategori_kas || !String(kategori_kas).trim()) {
      throw new HttpError(400, 'Kategori kas wajib diisi.');
    }
    const created = await withTransaction((tx) =>
      recordKasTransaction(tx, {
        tanggal,
        jenis,
        akun_id,
        akun_tujuan_id,
        kategori_kas: String(kategori_kas).trim(),
        unit_usaha: unit_usaha || null,
        sumber_modul: 'MANUAL',
        nominal,
        keterangan,
        user_id: req.user.id,
      })
    );
    return res.status(201).json({ success: true, data: created, message: 'Transaksi kas berhasil dicatat.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mencatat transaksi kas.');
  }
}

// ============================================================================
// 4. PENCATATAN PESANAN (kas_pesanan & kas_pesanan_detail)
// ============================================================================
export async function listPesanan(req, res) {
  try {
    const { status_bayar, status_pesanan, q } = req.query;
    const data = await withRead(async (tx) => {
      const [pesanan, details, akun, kontak, hutangPesanan] = await Promise.all([
        tx.getAll('pesanan', {}, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('pesanan_item'),
        tx.getAll('dompet'),
        tx.getAll('kontak'),
        tx.getAll('hutang_piutang', { sumber_modul: 'PESANAN' }),
      ]);
      const akunMap = new Map(akun.map((a) => [a.id, a.nama_akun]));
      const kontakMap = new Map(kontak.map((k) => [k.id, k]));
      const hpMap = new Map(hutangPesanan.map((h) => [Number(h.referensi_id), h]));
      const detailMap = new Map();
      for (const d of details) {
        if (!detailMap.has(d.pesanan_id)) detailMap.set(d.pesanan_id, []);
        detailMap.get(d.pesanan_id).push(d);
      }

      let rows = pesanan.map((p) => {
        const linkedHp = hpMap.get(Number(p.id)) || null;
        return {
          ...p,
          nama_akun: p.akun_kas_id ? akunMap.get(p.akun_kas_id) || '-' : null,
          kontak: p.kontak_id ? kontakMap.get(p.kontak_id) || null : null,
          items: detailMap.get(p.id) || [],
          sudah_hutang: Boolean(linkedHp),
          hutang_status: linkedHp?.status || null,
        };
      });

      if (status_bayar === 'BELUM_LUNAS') {
        rows = rows.filter((r) => r.status_bayar !== 'SUDAH_BAYAR' && r.status_pesanan !== 'DIBATALKAN');
      } else if (status_bayar) {
        rows = rows.filter((r) => r.status_bayar === status_bayar);
      }
      if (status_pesanan) {
        rows = rows.filter((r) => r.status_pesanan === status_pesanan);
      }
      if (q) {
        const kw = String(q).toLowerCase();
        rows = rows.filter(
          (r) =>
            String(r.no_pesanan || '').toLowerCase().includes(kw) ||
            String(r.nama_pemesan || '').toLowerCase().includes(kw) ||
            String(r.no_hp_pemesan || '').includes(kw)
        );
      }
      return rows;
    });
    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat daftar pesanan.');
  }
}

export async function createPesanan(req, res) {
  try {
    const {
      tanggal_pesan = todayDate(),
      tanggal_ambil_kirim = null,
      kontak_id = null,
      nama_pemesan = '',
      no_hp_pemesan = '',
      status_bayar = 'BELUM_BAYAR',
      nominal_dibayar = 0,
      akun_kas_id = null,
      catatan = '',
      items = [],
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      throw new HttpError(400, 'Minimal harus ada 1 item pesanan.');
    }

    const result = await withTransaction(async (tx) => {
      let resolvedKontakId = kontak_id ? Number(kontak_id) : null;
      let resolvedNama = String(nama_pemesan || '').trim();
      let resolvedHp = String(no_hp_pemesan || '').trim();

      if (resolvedKontakId) {
        const k = await tx.getById('kontak', resolvedKontakId);
        if (!k) throw new HttpError(404, 'Kontak pemesan tidak ditemukan.');
        if (!resolvedNama) resolvedNama = k.nama;
        if (!resolvedHp) resolvedHp = k.no_hp || '';
      } else {
        if (!resolvedNama) {
          throw new HttpError(400, 'Nama pemesan atau kontak wajib diisi.');
        }
      }

      let totalNominal = 0;
      const cleanItems = items.map((it) => {
        const qty = toNum(it.qty);
        const harga = toNum(it.harga_satuan);
        if (!it.nama_item || qty <= 0 || harga < 0) {
          throw new HttpError(400, 'Item pesanan tidak valid (nama, qty > 0, harga >= 0).');
        }
        const subtotal = Math.round(qty * harga);
        totalNominal += subtotal;
        return {
          produk_id: it.produk_id ? Number(it.produk_id) : null,
          nama_item: String(it.nama_item).trim(),
          qty,
          satuan: String(it.satuan || 'pcs').trim(),
          harga_satuan: harga,
          subtotal,
        };
      });

      let dibayar = 0;
      let finalStatusBayar = status_bayar;
      if (status_bayar === 'SUDAH_BAYAR') {
        dibayar = totalNominal;
      } else if (status_bayar === 'DP_SEBAGIAN') {
        dibayar = toNum(nominal_dibayar);
        if (dibayar <= 0 || dibayar >= totalNominal) {
          throw new HttpError(400, 'Nominal DP harus lebih dari 0 dan kurang dari total pesanan.');
        }
      } else {
        finalStatusBayar = 'BELUM_BAYAR';
        dibayar = 0;
      }

      const sisaTagihan = Math.max(0, totalNominal - dibayar);

      if (dibayar > 0 && !akun_kas_id) {
        throw new HttpError(400, 'Pilih dompet/rekening penerima untuk pembayaran/DP pesanan.');
      }
      if (dibayar > 0) {
        const akunKas = await tx.getById('dompet', Number(akun_kas_id));
        assertAkunUnitUsaha(akunKas, 'MART', 'pembayaran/DP pesanan Mart');
      }

      // Jika ada sisa tagihan > 0 dan belum punya kontak_id, buat kontak pembeli luar otomatis agar terhubung ke Piutang
      if (sisaTagihan > 0 && !resolvedKontakId) {
        const newKontak = await tx.insert('kontak', {
          tipe_kontak: 'PEMBELI_LUAR',
          warga_id: null,
          nama: resolvedNama,
          no_hp: resolvedHp,
          alamat: '',
          catatan: 'Otomatis dari pencatatan pesanan',
        });
        resolvedKontakId = newKontak.id;
      }

      // Generate no_pesanan PSN-YYYYMMDD-XXX
      const compact = String(tanggal_pesan).slice(0, 10).replace(/-/g, '');
      const head = `PSN-${compact}-`;
      const allPesanan = await tx.getAll('pesanan');
      let maxSeq = 0;
      for (const p of allPesanan) {
        if (String(p.no_pesanan || '').startsWith(head)) {
          const seq = parseInt(String(p.no_pesanan).slice(head.length), 10);
          if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
        }
      }
      const no_pesanan = `${head}${String(maxSeq + 1).padStart(3, '0')}`;

      const pesanan = await tx.insert('pesanan', {
        no_pesanan,
        tanggal_pesan: String(tanggal_pesan).slice(0, 10),
        tanggal_ambil_kirim: tanggal_ambil_kirim ? String(tanggal_ambil_kirim).slice(0, 10) : null,
        kontak_id: resolvedKontakId,
        nama_pemesan: resolvedNama,
        no_hp_pemesan: resolvedHp,
        total_nominal: totalNominal,
        status_bayar: finalStatusBayar,
        nominal_dibayar: dibayar,
        sisa_tagihan: sisaTagihan,
        akun_kas_id: dibayar > 0 ? Number(akun_kas_id) : null,
        status_pesanan: 'DIPESAN',
        catatan: String(catatan || ''),
        user_id: req.user.id,
      });

      for (const item of cleanItems) {
        await tx.insert('pesanan_item', {
          pesanan_id: pesanan.id,
          ...item,
        });
      }

      // Aturan 1: Jika SUDAH_BAYAR atau DP_SEBAGIAN -> otomatis KAS MASUK
      if (dibayar > 0) {
        await recordKasTransaction(tx, {
          tanggal: tanggal_pesan,
          jenis: 'MASUK',
          akun_id: akun_kas_id,
          kategori_kas: finalStatusBayar === 'DP_SEBAGIAN' ? 'DP Pesanan' : 'Pelunasan Pesanan',
          sumber_modul: 'PESANAN',
          referensi_id: pesanan.id,
          nominal: dibayar,
          keterangan: `${finalStatusBayar === 'DP_SEBAGIAN' ? 'DP' : 'Pembayaran Lunas'} Pesanan ${no_pesanan} (${resolvedNama})`,
          user_id: req.user.id,
        });
      }

      // Aturan 2: Jika masih ada sisa_tagihan > 0 -> otomatis masuk Piutang
      if (sisaTagihan > 0) {
        await tx.insert('hutang_piutang', {
          jenis: 'PIUTANG',
          kontak_id: resolvedKontakId,
          tanggal: String(tanggal_pesan).slice(0, 10),
          jatuh_tempo: tanggal_ambil_kirim ? String(tanggal_ambil_kirim).slice(0, 10) : null,
          total_nominal: totalNominal,
          sisa_nominal: sisaTagihan,
          status: dibayar > 0 ? 'CICILAN' : 'BELUM_LUNAS',
          keterangan: `Piutang Pesanan ${no_pesanan} - ${resolvedNama}`,
          sumber_modul: 'PESANAN',
          referensi_id: pesanan.id,
          user_id: req.user.id,
        });
      }

      return pesanan;
    });

    return res.status(201).json({ success: true, data: result, message: 'Pesanan berhasil dicatat.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mencatat pesanan.');
  }
}

export async function lunasiPesanan(req, res) {
  try {
    const id = Number(req.params.id);
    const { akun_kas_id, nominal_bayar, tanggal = todayDate(), keterangan = '' } = req.body;
    if (!akun_kas_id) {
      throw new HttpError(400, 'Pilih dompet/rekening tujuan pelunasan.');
    }

    const updated = await withTransaction(async (tx) => {
      const akunKas = await tx.getById('dompet', Number(akun_kas_id));
      assertAkunUnitUsaha(akunKas, 'MART', 'pelunasan pesanan Mart');

      const pesanan = await tx.getById('pesanan', id);
      if (!pesanan) throw new HttpError(404, 'Pesanan tidak ditemukan.');
      if (pesanan.status_pesanan === 'DIBATALKAN') {
        throw new HttpError(400, 'Pesanan yang dibatalkan tidak dapat dilunasi.');
      }
      const sisa = toNum(pesanan.sisa_tagihan);
      if (sisa <= 0 || pesanan.status_bayar === 'SUDAH_BAYAR') {
        throw new HttpError(400, 'Pesanan ini sudah lunas.');
      }

      const bayar = nominal_bayar !== undefined ? toNum(nominal_bayar) : sisa;
      if (bayar <= 0 || bayar > sisa) {
        throw new HttpError(400, `Nominal pembayaran harus antara Rp 1 dan Rp ${sisa.toLocaleString('id-ID')}.`);
      }

      const newDibayar = toNum(pesanan.nominal_dibayar) + bayar;
      const newSisa = Math.max(0, sisa - bayar);
      const newStatusBayar = newSisa === 0 ? 'SUDAH_BAYAR' : 'DP_SEBAGIAN';

      const upd = await tx.updateById('pesanan', id, {
        nominal_dibayar: newDibayar,
        sisa_tagihan: newSisa,
        status_bayar: newStatusBayar,
        akun_kas_id: Number(akun_kas_id),
      });

      await recordKasTransaction(tx, {
        tanggal,
        jenis: 'MASUK',
        akun_id: akun_kas_id,
        kategori_kas: 'Pelunasan Pesanan',
        sumber_modul: 'PESANAN',
        referensi_id: id,
        nominal: bayar,
        keterangan: keterangan || `Pelunasan Pesanan ${pesanan.no_pesanan} (${pesanan.nama_pemesan})`,
        user_id: req.user.id,
      });

      // Sinkronkan ke kas_hutang_piutang terkait
      const linkedHp = (await tx.getAll('hutang_piutang', { sumber_modul: 'PESANAN', referensi_id: id }))[0];
      if (linkedHp) {
        const sisaHp = Math.max(0, toNum(linkedHp.sisa_nominal) - bayar);
        await tx.updateById('hutang_piutang', linkedHp.id, {
          sisa_nominal: sisaHp,
          status: sisaHp === 0 ? 'LUNAS' : 'CICILAN',
        });
        await tx.insert('cicilan_hutang', {
          hutang_piutang_id: linkedHp.id,
          tanggal: String(tanggal).slice(0, 10),
          nominal: bayar,
          akun_id: Number(akun_kas_id),
          keterangan: `Pelunasan Pesanan ${pesanan.no_pesanan}`,
          user_id: req.user.id,
        });
      }

      return upd;
    });

    return res.json({ success: true, data: updated, message: 'Pembayaran pesanan berhasil dicatat.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal melunasi pesanan.');
  }
}

export async function catatHutangPesanan(req, res) {
  try {
    const id = Number(req.params.id);
    const result = await withTransaction(async (tx) => {
      const p = await tx.getById('pesanan', id);
      if (!p) throw new HttpError(404, 'Pesanan tidak ditemukan.');
      if (p.status_pesanan === 'DIBATALKAN') {
        throw new HttpError(400, 'Pesanan yang dibatalkan tidak dapat dicatat ke piutang.');
      }
      const sisa = toNum(p.sisa_tagihan);
      if (sisa <= 0 || p.status_bayar === 'SUDAH_BAYAR') {
        throw new HttpError(400, 'Pesanan ini sudah lunas.');
      }

      const existingHp = (await tx.getAll('hutang_piutang', { sumber_modul: 'PESANAN', referensi_id: id }))[0];
      if (existingHp) {
        return { hp: existingHp, alreadyExists: true };
      }

      let resolvedKontakId = p.kontak_id ? Number(p.kontak_id) : null;
      if (!resolvedKontakId) {
        const kontakList = await tx.getAll('kontak');
        const cleanNama = String(p.nama_pemesan || '').replace(/\s*\(BH-\d+\)\s*$/i, '').trim().toLowerCase();
        const found = kontakList.find((k) => {
          const kNama = String(k.nama || k.nama_kontak || '').trim().toLowerCase();
          return (
            kNama === String(p.nama_pemesan || '').trim().toLowerCase() ||
            (cleanNama && kNama === cleanNama) ||
            (p.no_hp_pemesan && String(k.no_hp || '').trim() === String(p.no_hp_pemesan).trim())
          );
        });
        if (found) {
          resolvedKontakId = found.id;
        } else {
          const createdKontak = await tx.insert('kontak', {
            tipe_kontak: 'WARGA',
            warga_id: null,
            nama: p.nama_pemesan || 'Warga Pemesan',
            no_hp: p.no_hp_pemesan || '',
            alamat: '',
            catatan: 'Otomatis dari Pencatatan Pesanan',
          });
          resolvedKontakId = createdKontak.id;
        }
      }

      if (!p.kontak_id && resolvedKontakId) {
        await tx.updateById('pesanan', p.id, { kontak_id: resolvedKontakId });
      }

      const hp = await tx.insert('hutang_piutang', {
        jenis: 'PIUTANG',
        kontak_id: resolvedKontakId,
        tanggal: String(p.tanggal_pesan || todayDate()).slice(0, 10),
        jatuh_tempo: p.tanggal_ambil_kirim ? String(p.tanggal_ambil_kirim).slice(0, 10) : null,
        total_nominal: toNum(p.total_nominal),
        sisa_nominal: sisa,
        status: toNum(p.nominal_dibayar) > 0 ? 'CICILAN' : 'BELUM_LUNAS',
        keterangan: `Piutang Pesanan ${p.no_pesanan} - ${p.nama_pemesan}`,
        sumber_modul: 'PESANAN',
        referensi_id: p.id,
        user_id: req.user.id,
      });

      return { hp, alreadyExists: false };
    });

    return res.status(result.alreadyExists ? 200 : 201).json({
      success: true,
      data: result.hp,
      message: result.alreadyExists
        ? 'Pesanan ini sudah tercatat di daftar Hutang & Piutang.'
        : 'Pesanan berhasil dicatat ke Hutang & Piutang!',
    });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mencatat pesanan ke hutang/piutang.');
  }
}

export async function updateStatusPesanan(req, res) {
  try {
    const id = Number(req.params.id);
    const { status_pesanan } = req.body;
    if (!['DIPESAN', 'SELESAI_DIAMBIL', 'DIBATALKAN'].includes(status_pesanan)) {
      throw new HttpError(400, 'Status pesanan tidak valid.');
    }
    let settledNow = false;
    const updated = await withTransaction(async (tx) => {
      const p = await tx.getById('pesanan', id);
      if (!p) throw new HttpError(404, 'Pesanan tidak ditemukan.');
      if (p.status_pesanan === status_pesanan) return p;

      if (p.status_pesanan === 'SELESAI_DIAMBIL' && status_pesanan === 'DIBATALKAN') {
        throw new HttpError(400, 'Pesanan yang sudah selesai tidak dapat dibatalkan.');
      }
      if (p.status_pesanan === 'DIBATALKAN' && status_pesanan === 'SELESAI_DIAMBIL') {
        throw new HttpError(400, 'Pesanan yang sudah dibatalkan tidak dapat diselesaikan.');
      }

      if (status_pesanan === 'DIBATALKAN') {
        const linkedHp = (await tx.getAll('hutang_piutang', { sumber_modul: 'PESANAN', referensi_id: id }))[0];
        if (linkedHp && linkedHp.status === 'BELUM_LUNAS' && toNum(linkedHp.sisa_nominal) === toNum(linkedHp.total_nominal)) {
          await tx.deleteById('hutang_piutang', linkedHp.id);
        }
        return tx.updateById('pesanan', id, { status_pesanan });
      }

      if (status_pesanan !== 'SELESAI_DIAMBIL') {
        return tx.updateById('pesanan', id, { status_pesanan });
      }

      const allAkun = await tx.getAll('dompet');
      const akunList = allAkun.filter((a) => inferAkunUnitUsaha(a) === 'MART');
      const tunaiAkun =
        akunList.find((a) => a.jenis === 'TUNAI' || /tunai|kas/i.test(String(a.nama_akun || ''))) ||
        akunList[0] ||
        null;
      const qrisAkun =
        akunList.find((a) => a.jenis === 'EWALLET' || a.jenis === 'BANK' || /qris|bank/i.test(String(a.nama_akun || ''))) ||
        akunList[0] ||
        null;

      const sisa = toNum(p.sisa_tagihan);
      if (p.status_bayar !== 'SUDAH_BAYAR' && sisa > 0) {
        const targetAkunId = p.akun_kas_id || tunaiAkun?.id || null;
        const upd = await tx.updateById('pesanan', id, {
          status_pesanan,
          nominal_dibayar: toNum(p.nominal_dibayar) + sisa,
          sisa_tagihan: 0,
          status_bayar: 'SUDAH_BAYAR',
          akun_kas_id: targetAkunId ? Number(targetAkunId) : null,
        });

        if (targetAkunId) {
          await recordKasTransaction(tx, {
            tanggal: todayDate(),
            jenis: 'MASUK',
            akun_id: targetAkunId,
            kategori_kas: 'Pelunasan Pesanan',
            sumber_modul: 'PESANAN',
            referensi_id: id,
            nominal: sisa,
            keterangan: `Pesanan Selesai & Lunas ${p.no_pesanan} (${p.nama_pemesan})`,
            user_id: req.user.id,
          });
          settledNow = true;
        }

        const linkedHp = (await tx.getAll('hutang_piutang', { sumber_modul: 'PESANAN', referensi_id: id }))[0];
        if (linkedHp) {
          const sisaHp = Math.max(0, toNum(linkedHp.sisa_nominal) - sisa);
          await tx.updateById('hutang_piutang', linkedHp.id, {
            sisa_nominal: sisaHp,
            status: sisaHp === 0 ? 'LUNAS' : 'CICILAN',
          });
        }

        return upd;
      }

      // Jika sudah SUDAH_BAYAR (mis. QRIS) namun belum tercatat ke kas_akun, sinkronkan ke kas
      if (p.status_bayar === 'SUDAH_BAYAR' && !p.akun_kas_id && toNum(p.nominal_dibayar) > 0 && qrisAkun) {
        const upd = await tx.updateById('pesanan', id, {
          status_pesanan,
          akun_kas_id: qrisAkun.id,
        });
        await recordKasTransaction(tx, {
          tanggal: todayDate(),
          jenis: 'MASUK',
          akun_id: qrisAkun.id,
          kategori_kas: 'Penjualan Pesanan QRIS',
          sumber_modul: 'PESANAN',
          referensi_id: id,
          nominal: toNum(p.nominal_dibayar),
          keterangan: `Pembayaran QRIS Pesanan ${p.no_pesanan} (${p.nama_pemesan})`,
          user_id: req.user.id,
        });
        settledNow = true;
        return upd;
      }

      return tx.updateById('pesanan', id, { status_pesanan });
    });

    return res.json({
      success: true,
      data: updated,
      message: settledNow
        ? 'Pesanan selesai (Oke) & dana berhasil masuk ke Pemasukan dan Total Saldo!'
        : 'Status pesanan berhasil diperbarui.',
    });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mengubah status pesanan.');
  }
}

// ============================================================================
// 5. HUTANG & PIUTANG (kas_hutang_piutang & kas_cicilan_hp)
// ============================================================================
export async function listHutangPiutang(req, res) {
  try {
    const { jenis, status } = req.query;
    const data = await withRead(async (tx) => {
      const [rows, kontak, cicilan] = await Promise.all([
        tx.getAll('hutang_piutang', {}, { orderBy: 'id', orderDir: 'DESC' }),
        tx.getAll('kontak'),
        tx.getAll('cicilan_hutang', {}, { orderBy: 'id', orderDir: 'DESC' }),
      ]);
      const kontakMap = new Map(kontak.map((k) => [k.id, k]));
      const cicilanMap = new Map();
      for (const c of cicilan) {
        if (!cicilanMap.has(c.hutang_piutang_id)) cicilanMap.set(c.hutang_piutang_id, []);
        cicilanMap.get(c.hutang_piutang_id).push(c);
      }

      let result = rows.map((r) => ({
        ...r,
        nama_kontak: kontakMap.get(r.kontak_id)?.nama || '-',
        tipe_kontak: kontakMap.get(r.kontak_id)?.tipe_kontak || '-',
        no_hp_kontak: kontakMap.get(r.kontak_id)?.no_hp || '',
        cicilan: cicilanMap.get(r.id) || [],
      }));

      if (jenis) result = result.filter((r) => r.jenis === jenis);
      if (status) result = result.filter((r) => r.status === status);
      return result;
    });
    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat data hutang & piutang.');
  }
}

export async function createHutangPiutang(req, res) {
  try {
    const { jenis, kontak_id, tanggal = todayDate(), jatuh_tempo = null, total_nominal, keterangan = '' } = req.body;
    if (!['HUTANG', 'PIUTANG'].includes(jenis)) {
      throw new HttpError(400, 'Jenis harus HUTANG atau PIUTANG.');
    }
    const nominal = toNum(total_nominal);
    if (!kontak_id || nominal <= 0) {
      throw new HttpError(400, 'Kontak dan nominal (> 0) wajib diisi.');
    }

    const created = await withTransaction(async (tx) => {
      const kontak = await tx.getById('kontak', Number(kontak_id));
      if (!kontak) throw new HttpError(404, 'Kontak tidak ditemukan.');

      return tx.insert('hutang_piutang', {
        jenis,
        kontak_id: kontak.id,
        tanggal: String(tanggal).slice(0, 10),
        jatuh_tempo: jatuh_tempo ? String(jatuh_tempo).slice(0, 10) : null,
        total_nominal: nominal,
        sisa_nominal: nominal,
        status: 'BELUM_LUNAS',
        keterangan: String(keterangan || ''),
        sumber_modul: 'MANUAL',
        referensi_id: null,
        user_id: req.user.id,
      });
    });

    return res.status(201).json({ success: true, data: created, message: `Catatan ${jenis.toLowerCase()} berhasil dibuat.` });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal membuat catatan hutang/piutang.');
  }
}

export async function bayarCicilanHutangPiutang(req, res) {
  try {
    const id = Number(req.params.id);
    const { nominal, akun_id, tanggal = todayDate(), keterangan = '' } = req.body;
    const bayar = toNum(nominal);
    if (bayar <= 0 || !akun_id) {
      throw new HttpError(400, 'Nominal pembayaran (> 0) dan dompet/rekening wajib diisi.');
    }

    const updated = await withTransaction(async (tx) => {
      const hp = await tx.getById('hutang_piutang', id);
      if (!hp) throw new HttpError(404, 'Data hutang/piutang tidak ditemukan.');
      if (hp.sumber_modul === 'PESANAN' || hp.sumber_modul === 'POS_PANEN') {
        const akunKas = await tx.getById('dompet', Number(akun_id));
        assertAkunUnitUsaha(akunKas, 'MART', 'pelunasan piutang Mart');
      }
      const sisa = toNum(hp.sisa_nominal);
      if (sisa <= 0 || hp.status === 'LUNAS') {
        throw new HttpError(400, 'Hutang/piutang ini sudah lunas.');
      }
      if (bayar > sisa) {
        throw new HttpError(400, `Nominal melebihi sisa tagihan (Rp ${sisa.toLocaleString('id-ID')}).`);
      }

      const kontak = await tx.getById('kontak', hp.kontak_id);
      const nextSisa = Math.max(0, sisa - bayar);
      const nextStatus = nextSisa === 0 ? 'LUNAS' : 'CICILAN';

      const upd = await tx.updateById('hutang_piutang', id, {
        sisa_nominal: nextSisa,
        status: nextStatus,
      });

      await tx.insert('cicilan_hutang', {
        hutang_piutang_id: id,
        tanggal: String(tanggal).slice(0, 10),
        nominal: bayar,
        akun_id: Number(akun_id),
        keterangan: String(keterangan || ''),
        user_id: req.user.id,
      });

      await recordKasTransaction(tx, {
        tanggal,
        jenis: hp.jenis === 'HUTANG' ? 'KELUAR' : 'MASUK',
        akun_id,
        kategori_kas: hp.jenis === 'HUTANG' ? 'Pembayaran Hutang' : 'Penerimaan Piutang',
        sumber_modul: 'HUTANG_PIUTANG',
        referensi_id: id,
        nominal: bayar,
        keterangan: keterangan || `${hp.jenis === 'HUTANG' ? 'Bayar Hutang ke' : 'Terima Piutang dari'} ${kontak?.nama || '-'}`,
        user_id: req.user.id,
      });

      // Jika berasal dari PESANAN, sinkronkan status pembayaran pesanan
      if (hp.sumber_modul === 'PESANAN' && hp.referensi_id) {
        const pesanan = await tx.getById('pesanan', hp.referensi_id);
        if (pesanan) {
          const newDibayar = toNum(pesanan.nominal_dibayar) + bayar;
          const newSisaPsn = Math.max(0, toNum(pesanan.total_nominal) - newDibayar);
          await tx.updateById('pesanan', pesanan.id, {
            nominal_dibayar: newDibayar,
            sisa_tagihan: newSisaPsn,
            status_bayar: newSisaPsn === 0 ? 'SUDAH_BAYAR' : 'DP_SEBAGIAN',
          });
        }
      }

      return upd;
    });

    return res.json({ success: true, data: updated, message: 'Pembayaran cicilan/pelunasan berhasil dicatat.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mencatat pembayaran hutang/piutang.');
  }
}

// ============================================================================
// 6. LAPORAN KEUANGAN & EXPORT EXCEL
// ============================================================================
async function buildLaporanData(rawStart, rawEnd) {
  let start = String(rawStart || '').slice(0, 10) || `${currentPeriod()}-01`;
  let end = String(rawEnd || '').slice(0, 10) || todayDate();
  if (start > end) {
    [start, end] = [end, start];
  }

  return withRead(async (tx) => {
    const [
      akun,
      transaksi,
      pesanan,
      pesananDetail,
      hutangPiutang,
      bsSetoran,
      bsPenarikan,
      bsJualPengepul,
      produkList,
    ] = await Promise.all([
      tx.getAll('dompet', {}, { orderBy: 'id', orderDir: 'ASC' }),
      tx.getAll('transaksi_kas', {}, { orderBy: 'tanggal', orderDir: 'ASC' }),
      tx.getAll('pesanan', {}, { orderBy: 'id', orderDir: 'DESC' }),
      tx.getAll('pesanan_item'),
      tx.getAll('hutang_piutang'),
      tx.getAll('setoran_sampah'),
      tx.getAll('tarik_sampah'),
      tx.getAll('jual_sampah'),
      tx.getAll('produk'),
    ]);

    const period = String(start).slice(0, 7);
    const txPeriode = transaksi.filter((t) => {
      const d = String(t.tanggal || '').slice(0, 10);
      return d >= start && d <= end;
    });

    const buildArusKasByFilter = (predicate, unitFilter = null) =>
      akun
        .filter((a) => !unitFilter || inferAkunUnitUsaha(a) === unitFilter)
        .map((a) => {
          let masuk = 0;
          let keluar = 0;
          let deltaSetelahEnd = 0;

          for (const t of transaksi) {
            if (!predicate(t)) continue;
            const d = String(t.tanggal || '').slice(0, 10);
            const nom = toNum(t.nominal);
            const inPeriod = d >= start && d <= end;
            const afterEnd = d > end;

            if (t.jenis === 'MASUK' && Number(t.akun_id) === Number(a.id)) {
              if (inPeriod) masuk += nom;
              if (afterEnd) deltaSetelahEnd += nom;
            } else if (t.jenis === 'KELUAR' && Number(t.akun_id) === Number(a.id)) {
              if (inPeriod) keluar += nom;
              if (afterEnd) deltaSetelahEnd -= nom;
            } else if (t.jenis === 'TRANSFER') {
              if (Number(t.akun_id) === Number(a.id)) {
                if (inPeriod) keluar += nom;
                if (afterEnd) deltaSetelahEnd -= nom;
              }
              if (Number(t.akun_tujuan_id) === Number(a.id)) {
                if (inPeriod) masuk += nom;
                if (afterEnd) deltaSetelahEnd += nom;
              }
            }
          }

          const saldoAkhir = toNum(a.saldo_saat_ini) - deltaSetelahEnd;
          const saldoAwal = saldoAkhir - (masuk - keluar);
          return {
            id: a.id,
            nama_akun: a.nama_akun,
            jenis: a.jenis,
            unit_usaha: inferAkunUnitUsaha(a),
            saldo_awal: saldoAwal,
            masuk,
            keluar,
            selisih: masuk - keluar,
            saldo_akhir: saldoAkhir,
          };
        });

    const akunObjMap = new Map(akun.map((a) => [Number(a.id), a]));

    // Arus Kas Gabungan, Khusus POS Buruan Sae / Mart, dan Khusus Bank Sampah
    const arusKasAkun = buildArusKasByFilter(() => true);
    const arusKasPos = buildArusKasByFilter((t) => inferTxUnitUsaha(t, akunObjMap) === 'MART', 'MART');
    const arusKasBankSampah = buildArusKasByFilter((t) => inferTxUnitUsaha(t, akunObjMap) === 'BANK_SAMPAH', 'BANK_SAMPAH');

    // Helper ringkasan Laba Rugi
    const summarizeLabaRugi = (list) => {
      const pMap = new Map();
      const kMap = new Map();
      let totMasuk = 0;
      let totKeluar = 0;
      for (const t of list) {
        const nom = toNum(t.nominal);
        if (t.jenis === 'MASUK') {
          totMasuk += nom;
          pMap.set(t.kategori_kas, (pMap.get(t.kategori_kas) || 0) + nom);
        } else if (t.jenis === 'KELUAR') {
          totKeluar += nom;
          kMap.set(t.kategori_kas, (kMap.get(t.kategori_kas) || 0) + nom);
        }
      }
      return {
        total_pemasukan: totMasuk,
        total_pengeluaran: totKeluar,
        surplus_defisit: totMasuk - totKeluar,
        rincian_pemasukan: Array.from(pMap.entries()).map(([kategori, total]) => ({ kategori, total })),
        rincian_pengeluaran: Array.from(kMap.entries()).map(([kategori, total]) => ({ kategori, total })),
        _pengeluaranMap: kMap,
      };
    };

    const labaRugiAll = summarizeLabaRugi(txPeriode);
    const labaRugiPos = summarizeLabaRugi(
      txPeriode.filter((t) => inferTxUnitUsaha(t, akunObjMap) === 'MART')
    );
    const labaRugiBankSampah = summarizeLabaRugi(
      txPeriode.filter((t) => inferTxUnitUsaha(t, akunObjMap) === 'BANK_SAMPAH')
    );

    const setoranPeriode = bsSetoran.filter((s) => {
      const d = String(s.tanggal || '').slice(0, 10);
      return d >= start && d <= end;
    });
    const penarikanPeriode = bsPenarikan.filter((p) => {
      const d = String(p.tanggal || '').slice(0, 10);
      return d >= start && d <= end;
    });
    const jualPengepulPeriode = bsJualPengepul.filter((j) => {
      const d = String(j.tanggal || '').slice(0, 10);
      return d >= start && d <= end;
    });

    const rekapBankSampah = {
      setoran_count: setoranPeriode.length,
      setoran_berat: Number(setoranPeriode.reduce((s, x) => s + toNum(x.total_berat), 0).toFixed(3)),
      setoran_nominal: setoranPeriode.reduce((s, x) => s + toNum(x.total_nominal_warga), 0),
      penarikan_count: penarikanPeriode.length,
      penarikan_nominal: penarikanPeriode.reduce((s, x) => s + toNum(x.nominal_tarik ?? x.nominal), 0),
      jual_pengepul_count: jualPengepulPeriode.length,
      jual_pengepul_berat: Number(jualPengepulPeriode.reduce((s, x) => s + toNum(x.total_berat), 0).toFixed(3)),
      jual_pengepul_nominal: jualPengepulPeriode.reduce((s, x) => s + toNum(x.total_nominal), 0),
    };

    const pengeluaranMap = labaRugiAll._pengeluaranMap;

    // Rekap Pesanan
    const pesananPeriode = pesanan.filter((p) => {
      const d = String(p.tanggal_pesan || '').slice(0, 10);
      return d >= start && d <= end && p.status_pesanan !== 'DIBATALKAN';
    });
    const rekapPesanan = {
      total_pesanan: pesananPeriode.length,
      sudah_bayar_count: pesananPeriode.filter((p) => p.status_bayar === 'SUDAH_BAYAR').length,
      belum_lunas_count: pesananPeriode.filter((p) => p.status_bayar !== 'SUDAH_BAYAR').length,
      total_nilai: pesananPeriode.reduce((s, p) => s + toNum(p.total_nominal), 0),
      total_terbayar: pesananPeriode.reduce((s, p) => s + toNum(p.nominal_dibayar), 0),
      total_sisa_tagihan: pesananPeriode.reduce((s, p) => s + toNum(p.sisa_tagihan), 0),
    };

    // Rekap Hutang Piutang
    const rekapHp = {
      hutang_aktif: hutangPiutang.filter((h) => h.jenis === 'HUTANG' && h.status !== 'LUNAS').reduce((s, h) => s + toNum(h.sisa_nominal), 0),
      piutang_aktif: hutangPiutang.filter((h) => h.jenis === 'PIUTANG' && h.status !== 'LUNAS').reduce((s, h) => s + toNum(h.sisa_nominal), 0),
      hutang_lunas_count: hutangPiutang.filter((h) => h.jenis === 'HUTANG' && h.status === 'LUNAS').length,
      piutang_lunas_count: hutangPiutang.filter((h) => h.jenis === 'PIUTANG' && h.status === 'LUNAS').length,
    };

    // Rincian Pendapatan Panen (gaya buku catatan: per Tanggal -> Produk -> Pembeli & Qty -> Nominal)
    const pesananDetailMap = new Map();
    for (const d of pesananDetail) {
      const pid = Number(d.pesanan_id);
      if (!pesananDetailMap.has(pid)) pesananDetailMap.set(pid, []);
      pesananDetailMap.get(pid).push(d);
    }
    const hariMap = new Map();
    const addPanenEntry = (tanggal, namaProduk, entry) => {
      const tgl = String(tanggal || '').slice(0, 10);
      if (!tgl) return;
      if (!hariMap.has(tgl)) hariMap.set(tgl, new Map());
      const prodMap = hariMap.get(tgl);
      const prodKey = String(namaProduk || 'Produk').trim();
      if (!prodMap.has(prodKey)) prodMap.set(prodKey, []);
      prodMap.get(prodKey).push(entry);
    };

    const produkMap = new Map(produkList.map((pr) => [Number(pr.id), pr]));
    const produkByNameMap = new Map(
      produkList.map((pr) => [String(pr.nama_produk || '').trim().toLowerCase(), pr])
    );
    const computeBeratKg = (it) => {
      const qty = toNum(it.qty);
      const prod =
        (it.produk_id ? produkMap.get(Number(it.produk_id)) : null) ||
        produkByNameMap.get(String(it.nama_item || '').trim().toLowerCase()) ||
        null;
      const beratGram = toNum(prod?.berat_gram);
      if (beratGram > 0) {
        return Math.round(((qty * beratGram) / 1000) * 1000) / 1000;
      }
      const sat = String(it.satuan || '').trim().toLowerCase();
      if (sat === 'kg') return Math.round(qty * 1000) / 1000;
      if (sat === 'ons') return Math.round(qty * 0.1 * 1000) / 1000;
      if (sat === 'gram' || sat === 'gr' || sat === 'g') return Math.round((qty / 1000) * 1000) / 1000;
      return null;
    };

    for (const p of pesananPeriode) {
      const items = pesananDetailMap.get(Number(p.id)) || [];
      for (const it of items) {
        addPanenEntry(p.tanggal_pesan, it.nama_item, {
          nama_pembeli: p.nama_pemesan || 'Warga',
          qty: toNum(it.qty),
          satuan: it.satuan || '',
          berat_kg: computeBeratKg(it),
          harga_satuan: toNum(it.harga_satuan),
          subtotal: toNum(it.subtotal),
          no_ref: p.no_pesanan,
          status_bayar: p.status_bayar,
        });
      }
    }

    let totalPendapatanPanen = 0;
    let totalPiutangPanen = 0;
    const hariPanenList = Array.from(hariMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([tanggal, prodMap]) => {
        let totalHari = 0;
        const produk = Array.from(prodMap.entries()).map(([nama_produk, items]) => {
          const total_produk = items.reduce((sum, x) => sum + toNum(x.subtotal), 0);
          totalHari += total_produk;
          for (const x of items) {
            if (x.status_bayar !== 'SUDAH_BAYAR') {
              totalPiutangPanen += toNum(x.subtotal);
            }
          }
          return { nama_produk, total_produk, items };
        });
        totalPendapatanPanen += totalHari;
        return { tanggal, total_hari: totalHari, produk };
      });
    const totalSaldoPanen = Math.max(0, totalPendapatanPanen - totalPiutangPanen);

    const stripInternal = ({ _pengeluaranMap, ...rest }) => rest;

    return {
      periode: { start, end },
      arus_kas_akun: arusKasAkun,
      arus_kas_pos: arusKasPos,
      arus_kas_bank_sampah: arusKasBankSampah,
      laba_rugi: stripInternal(labaRugiAll),
      laba_rugi_pos: stripInternal(labaRugiPos),
      laba_rugi_bank_sampah: stripInternal(labaRugiBankSampah),
      rekap_bank_sampah: rekapBankSampah,
      rekap_pesanan: rekapPesanan,
      rekap_hutang_piutang: rekapHp,
      rincian_pendapatan_panen: {
        total_pendapatan: totalPendapatanPanen,
        total_piutang: totalPiutangPanen,
        total_saldo_saat_ini: totalSaldoPanen,
        hari: hariPanenList,
      },
    };
  });
}

export async function getLaporanKeuangan(req, res) {
  try {
    const period = currentPeriod();
    const start = req.query.start || `${period}-01`;
    const end = req.query.end || todayDate();
    const data = await buildLaporanData(start, end);
    return res.json({ success: true, data });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat laporan keuangan.');
  }
}

export async function exportLaporanExcel(req, res) {
  try {
    const period = currentPeriod();
    const start = req.query.start || `${period}-01`;
    const end = req.query.end || todayDate();
    const data = await buildLaporanData(start, end);

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Sistem Manajemen Bumi Hade';

    const ws = wb.addWorksheet('Pendapatan Panen', {
      views: [{ state: 'frozen', ySplit: 5 }],
    });

    // Lebar kolom proporsional agar tidak ada teks terpotong
    ws.columns = [
      { key: 'tanggal', width: 15 },
      { key: 'produk', width: 22 },
      { key: 'pembeli', width: 28 },
      { key: 'qty', width: 10 },
      { key: 'satuan', width: 12 },
      { key: 'berat_kg', width: 13 },
      { key: 'harga', width: 16 },
      { key: 'nominal', width: 18 },
      { key: 'status', width: 15 },
    ];

    const thinBorder = {
      top: { style: 'thin', color: { argb: 'FFD6DFC8' } },
      left: { style: 'thin', color: { argb: 'FFD6DFC8' } },
      bottom: { style: 'thin', color: { argb: 'FFD6DFC8' } },
      right: { style: 'thin', color: { argb: 'FFD6DFC8' } },
    };

    // Kop Judul
    ws.mergeCells('A1:I1');
    ws.getCell('A1').value = 'KELOMPOK SWADAYA MASYARAKAT (KSM) BUMI HADE RW 11 — SAKUBUMI';
    ws.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F4C36' } };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 24;

    ws.mergeCells('A2:I2');
    ws.getCell('A2').value = 'LAPORAN RINCIAN PENDAPATAN PANEN & PENJUALAN';
    ws.getCell('A2').font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F4C36' } };
    ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 20;

    ws.mergeCells('A3:I3');
    ws.getCell('A3').value = `Periode: ${start} s/d ${end}`;
    ws.getCell('A3').font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF436152' } };
    ws.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(3).height = 18;

    ws.addRow([]);

    // Header Tabel (Baris 5)
    const headerRow = ws.addRow([
      'Tanggal',
      'Produk Panen',
      'Pembeli',
      'Qty',
      'Satuan',
      'Berat (kg)',
      'Harga Satuan',
      'Nominal',
      'Status',
    ]);
    headerRow.height = 24;
    headerRow.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F4C36' } };
      cell.border = thinBorder;
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 4 || colNumber === 6 || colNumber === 9 ? 'center' : colNumber === 7 || colNumber === 8 ? 'right' : 'left',
      };
    });

    // Isi Data
    let rowIdx = 0;
    for (const h of data.rincian_pendapatan_panen?.hari || []) {
      for (const prod of h.produk) {
        for (const it of prod.items) {
          const isLunas = it.status_bayar === 'SUDAH_BAYAR';
          const row = ws.addRow([
            h.tanggal,
            prod.nama_produk,
            it.nama_pembeli,
            it.qty,
            it.satuan,
            it.berat_kg !== null && it.berat_kg !== undefined ? it.berat_kg : '-',
            it.harga_satuan,
            it.subtotal,
            isLunas ? 'LUNAS' : 'BELUM LUNAS',
          ]);
          row.height = 20;
          const zebraFill = rowIdx % 2 === 1 ? 'FFFAF7E8' : 'FFFFFFFF';
          rowIdx += 1;

          row.eachCell((cell, colNumber) => {
            cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF151719' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
            cell.border = thinBorder;
            cell.alignment = {
              vertical: 'middle',
              horizontal: colNumber === 4 || colNumber === 6 || colNumber === 9 ? 'center' : colNumber === 7 || colNumber === 8 ? 'right' : 'left',
            };
            if (colNumber === 6 && typeof it.berat_kg === 'number') {
              cell.numFmt = '0.### "kg"';
            }
            if (colNumber === 7 || colNumber === 8) {
              cell.numFmt = '"Rp "#,##0';
            }
            if (colNumber === 8) {
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F4C36' } };
            }
            if (colNumber === 9) {
              cell.font = {
                name: 'Calibri',
                size: 9,
                bold: true,
                color: { argb: isLunas ? 'FF047857' : 'FFBE123C' },
              };
            }
          });
        }
      }
    }

    ws.addRow([]);

    const addSummaryRow = (label, value, bgArgb, textArgb) => {
      const r = ws.addRow([label, '', '', '', '', '', '', value, '']);
      r.height = 22;
      ws.mergeCells(`A${r.number}:G${r.number}`);
      for (let c = 1; c <= 9; c++) {
        const cell = r.getCell(c);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
        cell.border = thinBorder;
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: textArgb } };
        cell.alignment = {
          vertical: 'middle',
          horizontal: c <= 7 ? 'right' : c === 8 ? 'right' : 'center',
        };
      }
      r.getCell(8).numFmt = '"Rp "#,##0';
    };

    addSummaryRow(
      'TOTAL PENDAPATAN PANEN',
      data.rincian_pendapatan_panen?.total_pendapatan || 0,
      'FFEBF5D6',
      'FF0F4C36'
    );
    addSummaryRow(
      'PIUTANG SAAT INI (BELUM LUNAS)',
      data.rincian_pendapatan_panen?.total_piutang || 0,
      'FFFFF1F2',
      'FFBE123C'
    );
    addSummaryRow(
      'SALDO SAAT INI (SUDAH TERBAYAR)',
      data.rincian_pendapatan_panen?.total_saldo_saat_ini || 0,
      'FFECFDF5',
      'FF047857'
    );

    // Sheet 2: Rekap Per Item (termasuk Total Berat)
    const wsRekap = wb.addWorksheet('Rekap Per Item', {
      views: [{ state: 'frozen', ySplit: 5 }],
    });
    wsRekap.columns = [
      { key: 'no', width: 6 },
      { key: 'nama_produk', width: 28 },
      { key: 'total_qty', width: 18 },
      { key: 'total_berat', width: 16 },
      { key: 'transaksi', width: 13 },
      { key: 'total_nominal', width: 20 },
    ];

    wsRekap.mergeCells('A1:F1');
    wsRekap.getCell('A1').value = 'KELOMPOK SWADAYA MASYARAKAT (KSM) BUMI HADE RW 11 — SAKUBUMI';
    wsRekap.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F4C36' } };
    wsRekap.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    wsRekap.getRow(1).height = 24;

    wsRekap.mergeCells('A2:F2');
    wsRekap.getCell('A2').value = 'LAPORAN REKAPITULASI PENDAPATAN PANEN PER ITEM';
    wsRekap.getCell('A2').font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F4C36' } };
    wsRekap.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
    wsRekap.getRow(2).height = 20;

    wsRekap.mergeCells('A3:F3');
    wsRekap.getCell('A3').value = `Periode: ${start} s/d ${end}`;
    wsRekap.getCell('A3').font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF436152' } };
    wsRekap.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };
    wsRekap.getRow(3).height = 18;

    wsRekap.addRow([]);

    const rekapHeaderRow = wsRekap.addRow([
      'No',
      'Nama Item / Produk',
      'Total Qty',
      'Total Berat (kg)',
      'Transaksi',
      'Total Nominal',
    ]);
    rekapHeaderRow.height = 24;
    rekapHeaderRow.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F4C36' } };
      cell.border = thinBorder;
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 1 || colNumber === 3 || colNumber === 4 || colNumber === 5 ? 'center' : colNumber === 6 ? 'right' : 'left',
      };
    });

    const itemRekapMap = new Map();
    for (const h of data.rincian_pendapatan_panen?.hari || []) {
      for (const prod of h.produk) {
        const key = String(prod.nama_produk || 'Produk').trim();
        if (!itemRekapMap.has(key)) {
          itemRekapMap.set(key, {
            nama_produk: key,
            qtyMap: new Map(),
            total_berat_kg: 0,
            has_berat: false,
            transaksi_count: 0,
            total_nominal: 0,
          });
        }
        const entry = itemRekapMap.get(key);
        for (const it of prod.items) {
          const sat = String(it.satuan || '').trim() || 'pcs';
          entry.qtyMap.set(sat, (entry.qtyMap.get(sat) || 0) + toNum(it.qty));
          if (typeof it.berat_kg === 'number' && !Number.isNaN(it.berat_kg)) {
            entry.total_berat_kg += it.berat_kg;
            entry.has_berat = true;
          }
          entry.transaksi_count += 1;
          entry.total_nominal += toNum(it.subtotal);
        }
      }
    }

    const rekapList = Array.from(itemRekapMap.values()).sort((a, b) => b.total_nominal - a.total_nominal);
    rekapList.forEach((item, idx) => {
      const qtyLabel = Array.from(item.qtyMap.entries())
        .map(([sat, qty]) => `${Number(qty.toFixed(3))} ${sat}`)
        .join(', ');
      const beratVal = item.has_berat ? Math.round(item.total_berat_kg * 1000) / 1000 : '-';
      const r = wsRekap.addRow([
        idx + 1,
        item.nama_produk,
        qtyLabel,
        beratVal,
        `${item.transaksi_count}x`,
        item.total_nominal,
      ]);
      r.height = 20;
      const zebraFill = idx % 2 === 0 ? 'FFFAF7E8' : 'FFFFFFFF';
      r.eachCell((cell, colNumber) => {
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF151719' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
        cell.border = thinBorder;
        cell.alignment = {
          vertical: 'middle',
          horizontal: colNumber === 1 || colNumber === 3 || colNumber === 4 || colNumber === 5 ? 'center' : colNumber === 6 ? 'right' : 'left',
        };
        if (colNumber === 4 && typeof beratVal === 'number') {
          cell.numFmt = '0.### "kg"';
        }
        if (colNumber === 6) {
          cell.numFmt = '"Rp "#,##0';
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F4C36' } };
        }
      });
    });

    wsRekap.addRow([]);
    const addRekapSummaryRow = (label, value, bgArgb, textArgb) => {
      const r = wsRekap.addRow([label, '', '', '', '', value]);
      r.height = 22;
      wsRekap.mergeCells(`A${r.number}:E${r.number}`);
      for (let c = 1; c <= 6; c++) {
        const cell = r.getCell(c);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
        cell.border = thinBorder;
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: textArgb } };
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      }
      r.getCell(6).numFmt = '"Rp "#,##0';
    };
    addRekapSummaryRow('TOTAL PENDAPATAN PANEN', data.rincian_pendapatan_panen?.total_pendapatan || 0, 'FFEBF5D6', 'FF0F4C36');
    addRekapSummaryRow('PIUTANG SAAT INI (BELUM LUNAS)', data.rincian_pendapatan_panen?.total_piutang || 0, 'FFFFF1F2', 'FFBE123C');
    addRekapSummaryRow('SALDO SAAT INI (SUDAH TERBAYAR)', data.rincian_pendapatan_panen?.total_saldo_saat_ini || 0, 'FFECFDF5', 'FF047857');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Pendapatan-Panen-Bumi-Hade-${start}-${end}.xlsx"`);
    await wb.xlsx.write(res);
    return res.end();
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mengekspor laporan Excel.');
  }
}
