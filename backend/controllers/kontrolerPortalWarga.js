import { withRead, withTransaction } from '../config/basisData.js';
import {
  generateDocNo,
  handleControllerError,
  HttpError,
  inferAkunUnitUsaha,
  recordKasTransaction,
  todayDate,
  toNum,
} from '../utils/helpers.js';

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
          nominal: toNum(p.nominal_tarik ?? p.nominal),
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

export async function tarikDanaWarga(req, res) {
  try {
    const wargaId = Number(req.user?.warga_id);
    if (!wargaId) {
      throw new HttpError(404, 'Akun Anda belum terhubung dengan data Warga Bank Sampah.');
    }

    const { nominal: rawNominal, metode = 'Tunai', keterangan = '' } = req.body;
    const nominal = Math.round(toNum(rawNominal));
    if (nominal <= 0) {
      throw new HttpError(400, 'Nominal penarikan harus lebih dari Rp 0.');
    }
    if (!['Tunai', 'Transfer'].includes(metode)) {
      throw new HttpError(400, 'Metode pencairan harus Tunai atau Transfer.');
    }

    const result = await withTransaction(async (tx) => {
      const warga = await tx.getById('warga', wargaId);
      if (!warga) throw new HttpError(404, 'Data warga tidak ditemukan.');

      const saldoSebelum = toNum(warga.saldo_bank_sampah);
      if (nominal > saldoSebelum) {
        throw new HttpError(
          400,
          `Saldo tabungan tidak mencukupi (tersedia Rp ${saldoSebelum.toLocaleString('id-ID')}).`
        );
      }

      const allAkun = await tx.getAll('kas_akun');
      const akunList = allAkun.filter((a) => inferAkunUnitUsaha(a) === 'BANK_SAMPAH');
      const preferTransfer = metode === 'Transfer';
      const targetAkun =
        akunList.find((a) =>
          preferTransfer
            ? (a.jenis === 'BANK' || a.jenis === 'EWALLET') && toNum(a.saldo_saat_ini) >= nominal
            : a.jenis === 'TUNAI' && toNum(a.saldo_saat_ini) >= nominal
        ) ||
        akunList.find((a) => toNum(a.saldo_saat_ini) >= nominal) ||
        null;

      if (!targetAkun) {
        throw new HttpError(
          400,
          'Saldo dompet Bank Sampah belum mencukupi untuk pencairan dana ini. Silakan hubungi pengurus.'
        );
      }

      const tglStr = todayDate();
      const no_penarikan = await generateDocNo(tx, 'bs_penarikan', 'no_penarikan', 'TRK', tglStr);

      const penarikan = await tx.insert('bs_penarikan', {
        no_penarikan,
        warga_id: warga.id,
        tanggal: tglStr,
        metode,
        nominal_tarik: nominal,
        akun_kas_id: targetAkun.id,
        keterangan: String(keterangan || '').trim(),
        user_id: req.user.id,
      });

      const saldoSesudah = saldoSebelum - nominal;
      await tx.updateById('warga', warga.id, { saldo_bank_sampah: saldoSesudah });

      await tx.insert('bs_mutasi_saldo', {
        warga_id: warga.id,
        jenis: 'DEBIT',
        nominal,
        saldo_sebelum: saldoSebelum,
        saldo_sesudah: saldoSesudah,
        referensi_tipe: 'PENARIKAN',
        referensi_id: penarikan.id,
        keterangan: `Penarikan Tabungan (${metode}) ${no_penarikan}`,
        user_id: req.user.id,
      });

      // Catat sebagai KAS KELUAR di admin (kas_transaksi)
      await recordKasTransaction(tx, {
        tanggal: tglStr,
        jenis: 'KELUAR',
        akun_id: targetAkun.id,
        kategori_kas: 'Pencairan Tabungan Warga',
        sumber_modul: 'BANK_SAMPAH',
        referensi_id: penarikan.id,
        nominal,
        keterangan: `Pencairan Tabungan ${warga.kode_warga} (${warga.nama_warga}) - ${no_penarikan}`,
        user_id: req.user.id,
      });

      return { ...penarikan, saldo_sebelum: saldoSebelum, saldo_warga_terbaru: saldoSesudah };
    });

    return res.status(201).json({
      success: true,
      data: result,
      message: `Penarikan Rp ${nominal.toLocaleString('id-ID')} berhasil & tercatat sebagai Kas Keluar!`,
    });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memproses penarikan dana.');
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
    const { items = [], tanggal_ambil_kirim = null, catatan = '', metode_pembayaran = 'CASH' } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      throw new HttpError(400, 'Pilih minimal 1 produk sebelum membuat pesanan.');
    }
    const isQris = String(metode_pembayaran || '').toUpperCase() === 'QRIS';

    const result = await withTransaction(async (tx) => {
      const produkList = await tx.getAll('pos_produk');
      const produkMap = new Map(produkList.map((p) => [Number(p.id), p]));

      let warga = null;
      if (req.user?.warga_id) {
        warga = await tx.getById('warga', Number(req.user.warga_id));
      }

      let totalNominal = 0;
      const stockUpdates = [];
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
        const stokTersedia = toNum(produk.stok);
        if (stokTersedia <= 0) {
          throw new HttpError(400, `Stok ${produk.nama_produk} sudah habis.`);
        }
        if (qty > stokTersedia) {
          throw new HttpError(
            400,
            `Stok ${produk.nama_produk} tidak mencukupi (tersisa ${stokTersedia} ${produk.satuan}).`
          );
        }
        stockUpdates.push({
          id: produk.id,
          newStok: Math.max(0, Number((stokTersedia - qty).toFixed(2))),
        });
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

      const noPesanan = await generateDocNo(tx, 'kas_pesanan', 'no_pesanan', 'PSN');
      const namaPemesan = warga?.kode_warga
        ? `${req.user.nama} (${warga.kode_warga})`
        : req.user.nama;

      let qrisAkun = null;
      if (isQris) {
        const allAkun = await tx.getAll('kas_akun');
        const martAkun = allAkun.filter((a) => inferAkunUnitUsaha(a) === 'MART');
        qrisAkun =
          martAkun.find(
            (a) =>
              a.jenis === 'EWALLET' ||
              a.jenis === 'BANK' ||
              /qris|bank|transfer|rekening/i.test(String(a.nama_akun || ''))
          ) ||
          martAkun[0] ||
          null;
        if (!qrisAkun) {
          throw new HttpError(400, 'Dompet QRIS Mart belum tersedia. Hubungi pengurus.');
        }
      }

      const pesanan = await tx.insert('kas_pesanan', {
        no_pesanan: noPesanan,
        tanggal_pesan: todayDate(),
        tanggal_ambil_kirim: tanggal_ambil_kirim || null,
        kontak_id: null,
        nama_pemesan: namaPemesan,
        no_hp_pemesan: req.user.no_hp || warga?.no_hp || '',
        total_nominal: totalNominal,
        status_bayar: isQris ? 'SUDAH_BAYAR' : 'BELUM_BAYAR',
        nominal_dibayar: isQris ? totalNominal : 0,
        sisa_tagihan: isQris ? 0 : totalNominal,
        akun_kas_id: isQris && qrisAkun ? qrisAkun.id : null,
        status_pesanan: 'DIPESAN',
        catatan: String(catatan || '').trim(),
        user_id: req.user.id,
      });

      if (isQris && qrisAkun && totalNominal > 0) {
        await recordKasTransaction(tx, {
          tanggal: todayDate(),
          jenis: 'MASUK',
          akun_id: qrisAkun.id,
          kategori_kas: 'Penjualan Pesanan QRIS',
          sumber_modul: 'PESANAN',
          referensi_id: pesanan.id,
          nominal: totalNominal,
          keterangan: `Pembayaran QRIS Pesanan ${noPesanan} (${namaPemesan})`,
          user_id: req.user.id,
        });
      }

      const insertedItems = [];
      for (const item of cleanItems) {
        const det = await tx.insert('kas_pesanan_detail', {
          pesanan_id: pesanan.id,
          ...item,
        });
        insertedItems.push(det);
      }

      for (const upd of stockUpdates) {
        await tx.updateById('pos_produk', upd.id, { stok: upd.newStok });
      }

      return { ...pesanan, items: insertedItems };
    });

    return res.status(201).json({
      success: true,
      data: result,
      message: isQris
        ? 'Pesanan berhasil dibayar via QRIS (Lunas) dan masuk ke Pencatatan Pesanan!'
        : 'Pesanan berhasil dikirim! Silakan bayar cash saat ambil/antar.',
    });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal membuat pesanan.');
  }
}
