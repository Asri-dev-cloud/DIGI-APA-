export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function toNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function todayDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentPeriod() {
  return todayDate().slice(0, 7);
}

export async function generateDocNo(tx, table, col, prefix, dateStr = todayDate()) {
  const compact = String(dateStr).slice(0, 10).replace(/-/g, '');
  const head = `${prefix}-${compact}-`;
  const rows = await tx.getAll(table);
  let maxSeq = 0;
  for (const r of rows) {
    const val = String(r[col] || '');
    if (val.startsWith(head)) {
      const seq = parseInt(val.slice(head.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return `${head}${String(maxSeq + 1).padStart(3, '0')}`;
}

/**
 * Mencatat transaksi kas dan memperbarui saldo kas_akun secara atomik.
 */
export async function recordKasTransaction(tx, payload) {
  const {
    tanggal = todayDate(),
    jenis,
    akun_id,
    akun_tujuan_id = null,
    kategori_kas,
    sumber_modul = 'MANUAL',
    referensi_id = null,
    nominal,
    keterangan = '',
    user_id = null,
  } = payload;

  const amount = toNum(nominal);
  if (amount <= 0) {
    throw new HttpError(400, 'Nominal transaksi kas harus lebih dari 0.');
  }
  if (!['MASUK', 'KELUAR', 'TRANSFER'].includes(jenis)) {
    throw new HttpError(400, 'Jenis transaksi kas tidak valid.');
  }

  const akunAsal = await tx.getById('kas_akun', akun_id);
  if (!akunAsal) {
    throw new HttpError(404, 'Dompet/rekening asal tidak ditemukan.');
  }

  if (jenis === 'MASUK') {
    await tx.increment('kas_akun', akunAsal.id, 'saldo_saat_ini', amount);
  } else if (jenis === 'KELUAR') {
    if (toNum(akunAsal.saldo_saat_ini) < amount) {
      throw new HttpError(400, `Saldo ${akunAsal.nama_akun} tidak mencukupi (tersedia Rp ${toNum(akunAsal.saldo_saat_ini).toLocaleString('id-ID')}).`);
    }
    await tx.increment('kas_akun', akunAsal.id, 'saldo_saat_ini', -amount);
  } else if (jenis === 'TRANSFER') {
    if (!akun_tujuan_id || Number(akun_tujuan_id) === Number(akun_id)) {
      throw new HttpError(400, 'Dompet/rekening tujuan harus berbeda dari dompet asal.');
    }
    const akunTujuan = await tx.getById('kas_akun', akun_tujuan_id);
    if (!akunTujuan) {
      throw new HttpError(404, 'Dompet/rekening tujuan tidak ditemukan.');
    }
    if (toNum(akunAsal.saldo_saat_ini) < amount) {
      throw new HttpError(400, `Saldo ${akunAsal.nama_akun} tidak mencukupi untuk transfer.`);
    }
    await tx.increment('kas_akun', akunAsal.id, 'saldo_saat_ini', -amount);
    await tx.increment('kas_akun', akunTujuan.id, 'saldo_saat_ini', amount);
  }

  const no_transaksi = await generateDocNo(tx, 'kas_transaksi', 'no_transaksi', 'KAS', tanggal);

  return tx.insert('kas_transaksi', {
    no_transaksi,
    tanggal: String(tanggal).slice(0, 10),
    jenis,
    akun_id: Number(akun_id),
    akun_tujuan_id: jenis === 'TRANSFER' ? Number(akun_tujuan_id) : null,
    kategori_kas: kategori_kas || (jenis === 'TRANSFER' ? 'Transfer Antar Dompet' : 'Umum'),
    sumber_modul,
    referensi_id: referensi_id ? Number(referensi_id) : null,
    nominal: amount,
    keterangan: keterangan || '',
    user_id: user_id ? Number(user_id) : null,
  });
}

export function handleControllerError(res, err, fallbackMsg = 'Terjadi kesalahan pada server.') {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ success: false, message: err.message });
  }
  console.error(fallbackMsg, err);
  return res.status(500).json({ success: false, message: err?.message || fallbackMsg });
}
