export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const VALID_UNIT_USAHA = ['MART', 'BANK_SAMPAH'];

export const DEFAULT_WALLET_NAMES = new Set([
  'tunai mart',
  'qris mart',
  'tunai bank sampah',
  'qris bank sampah',
]);

export function isDefaultAkun(akun) {
  if (!akun) return false;
  if (akun.is_default === true) return true;
  const nama = String(akun.nama_akun || '').trim().toLowerCase();
  const norek = String(akun.nomor_rekening || '').trim().toUpperCase();
  return DEFAULT_WALLET_NAMES.has(nama) || norek === 'QRIS-MART' || norek === 'QRIS-BANKSAMPAH';
}

export function inferAkunUnitUsaha(akun) {
  const u = String(akun?.unit_usaha || '').toUpperCase();
  if (VALID_UNIT_USAHA.includes(u)) return u;
  return /sampah/i.test(String(akun?.nama_akun || '')) ? 'BANK_SAMPAH' : 'MART';
}

export function inferTxUnitUsaha(txRow, akunMap = null) {
  const u = String(txRow?.unit_usaha || '').toUpperCase();
  if (VALID_UNIT_USAHA.includes(u)) return u;
  if (txRow?.sumber_modul === 'BANK_SAMPAH') return 'BANK_SAMPAH';
  if (['POS_PANEN', 'PESANAN'].includes(txRow?.sumber_modul)) return 'MART';
  const akun = akunMap?.get?.(Number(txRow?.akun_id));
  if (akun) return inferAkunUnitUsaha(akun);
  return 'MART';
}

export function assertAkunUnitUsaha(akun, expectedUnit, actionLabel = 'transaksi ini') {
  if (!akun) {
    throw new HttpError(404, 'Dompet/rekening tidak ditemukan.');
  }
  const actual = inferAkunUnitUsaha(akun);
  if (actual !== expectedUnit) {
    const unitLabel = expectedUnit === 'BANK_SAMPAH' ? 'Bank Sampah' : 'Mart';
    throw new HttpError(
      400,
      `Dompet "${akun.nama_akun}" bukan dompet ${unitLabel}. Pilih dompet ${unitLabel} untuk ${actionLabel}.`
    );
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
    unit_usaha = null,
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

  const akunAsalUnit = inferAkunUnitUsaha(akunAsal);
  let resolvedUnit = akunAsalUnit;

  if (sumber_modul === 'POS_PANEN' || sumber_modul === 'PESANAN') {
    assertAkunUnitUsaha(akunAsal, 'MART', 'transaksi Mart/POS/Pesanan');
    resolvedUnit = 'MART';
  } else if (sumber_modul === 'BANK_SAMPAH') {
    assertAkunUnitUsaha(akunAsal, 'BANK_SAMPAH', 'transaksi Bank Sampah');
    resolvedUnit = 'BANK_SAMPAH';
  } else if (unit_usaha) {
    const reqUnit = String(unit_usaha).toUpperCase();
    if (!VALID_UNIT_USAHA.includes(reqUnit)) {
      throw new HttpError(400, 'Unit usaha tidak valid (harus MART atau BANK_SAMPAH).');
    }
    assertAkunUnitUsaha(akunAsal, reqUnit, 'transaksi kas ini');
    resolvedUnit = reqUnit;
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
    if (inferAkunUnitUsaha(akunTujuan) !== akunAsalUnit) {
      throw new HttpError(
        400,
        'Transfer antar dompet hanya diperbolehkan dalam unit usaha yang sama (Mart ke Mart, atau Bank Sampah ke Bank Sampah) agar kas tidak tercampur.'
      );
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
    unit_usaha: resolvedUnit,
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
