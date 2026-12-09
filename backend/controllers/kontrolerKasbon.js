import pool, { withTransaction } from '../config/basisData.js';
import { logAudit } from '../utils/audit.js';

const DEBT_COLS = `id, id_toko AS store_id, tipe AS type, nama_kontak AS contact_name, telepon_kontak AS contact_phone,
  total_nominal AS total_amount, sisa_nominal AS remaining_amount,
  DATE_FORMAT(jatuh_tempo, '%Y-%m-%d') AS due_date,
  status, keterangan AS description, dibuat_pada AS created_at`;

export async function listDebts(req, res) {
  try {
    const { type, status } = req.query;
    let sql = `
      SELECT ${DEBT_COLS}
      FROM hutang_piutang
      WHERE id_toko = ?
    `;
    const params = [req.user.store_id];

    if (type === 'receivable' || type === 'payable') {
      sql += ' AND tipe = ?';
      params.push(type);
    }
    if (status && ['unpaid', 'partial', 'paid'].includes(status)) {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql +=
      " ORDER BY CASE status WHEN 'unpaid' THEN 1 WHEN 'partial' THEN 2 ELSE 3 END, jatuh_tempo ASC, id DESC";

    const [debts] = await pool.query(sql, params);

    const [payments] = await pool.query(
      `SELECT dp.id, dp.id_hutang AS debt_id, dp.id_dompet AS wallet_id, dp.nominal AS amount,
              DATE_FORMAT(dp.tanggal_bayar, '%Y-%m-%d') AS payment_date,
              dp.catatan AS note, w.nama AS wallet_name
       FROM pembayaran_hutang dp
       JOIN dompet w ON w.id = dp.id_dompet
       WHERE dp.id_toko = ?
       ORDER BY dp.tanggal_bayar DESC, dp.id DESC`,
      [req.user.store_id]
    );

    const paymentsByDebt = payments.reduce((acc, p) => {
      if (!acc[p.debt_id]) acc[p.debt_id] = [];
      acc[p.debt_id].push(p);
      return acc;
    }, {});

    const enriched = debts.map((d) => ({
      ...d,
      payments: paymentsByDebt[d.id] || [],
    }));

    return res.json({ success: true, debts: enriched });
  } catch (error) {
    console.error('listDebts error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat data kasbon.' });
  }
}

export async function createDebt(req, res) {
  try {
    const { type, contactName, contactPhone, totalAmount, dueDate, description } = req.body || {};
    const numTotal = Number(totalAmount);

    if (!['receivable', 'payable'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Tipe kasbon tidak valid.' });
    }
    if (!contactName || !String(contactName).trim() || !Number.isFinite(numTotal) || numTotal <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Nama kontak dan nominal (> 0) wajib diisi.',
      });
    }

    const [insert] = await pool.query(
      `INSERT INTO hutang_piutang
       (id_toko, tipe, nama_kontak, telepon_kontak, total_nominal, sisa_nominal, jatuh_tempo, status, keterangan)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'unpaid', ?)`,
      [
        req.user.store_id,
        type,
        String(contactName).trim(),
        contactPhone ? String(contactPhone).trim() : null,
        numTotal,
        numTotal,
        dueDate || null,
        description ? String(description).trim() : null,
      ]
    );

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'DEBT_CREATED',
      entityType: 'debt',
      entityId: insert.insertId,
      details: { type, contactName: String(contactName).trim(), totalAmount: numTotal },
    });

    const [rows] = await pool.query(`SELECT ${DEBT_COLS} FROM hutang_piutang WHERE id = ? AND id_toko = ?`, [
      insert.insertId,
      req.user.store_id,
    ]);

    return res.status(201).json({
      success: true,
      message: 'Catatan hutang/piutang berhasil disimpan.',
      debt: rows[0],
    });
  } catch (error) {
    console.error('createDebt error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan catatan kasbon.' });
  }
}

export async function payDebt(req, res) {
  try {
    const { id } = req.params;
    const { walletId, amount, paymentDate, note } = req.body || {};
    const payAmount = Number(amount);

    if (!walletId || !Number.isFinite(payAmount) || payAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Dompet dan nominal pembayaran (> 0) wajib diisi.',
      });
    }

    const pDate =
      typeof paymentDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(paymentDate.trim())
        ? paymentDate.trim()
        : new Date().toISOString().slice(0, 10);

    const outcome = await withTransaction(async (conn) => {
      const [debtRows] = await conn.query(
        `SELECT ${DEBT_COLS} FROM hutang_piutang WHERE id = ? AND id_toko = ? FOR UPDATE`,
        [id, req.user.store_id]
      );
      if (!debtRows.length) {
        const err = new Error('Catatan kasbon tidak ditemukan.');
        err.statusCode = 404;
        throw err;
      }

      const debt = debtRows[0];
      if (debt.status === 'paid' || Number(debt.remaining_amount) <= 0) {
        const err = new Error('Kasbon ini sudah lunas.');
        err.statusCode = 400;
        throw err;
      }
      if (payAmount > Number(debt.remaining_amount)) {
        const err = new Error('Nominal pembayaran melebihi sisa tagihan.');
        err.statusCode = 400;
        throw err;
      }

      const [walletRows] = await conn.query(
        'SELECT id, nama AS name, saldo AS balance FROM dompet WHERE id = ? AND id_toko = ? FOR UPDATE',
        [walletId, req.user.store_id]
      );
      if (!walletRows.length) {
        const err = new Error('Dompet tidak ditemukan.');
        err.statusCode = 404;
        throw err;
      }

      const isReceivable = debt.type === 'receivable';
      if (!isReceivable && Number(walletRows[0].balance) < payAmount) {
        const err = new Error(`Saldo ${walletRows[0].name} tidak mencukupi untuk membayar hutang.`);
        err.statusCode = 400;
        throw err;
      }

      const nextRemaining = Number(debt.remaining_amount) - payAmount;
      const nextStatus = nextRemaining <= 0 ? 'paid' : 'partial';

      await conn.query(
        `INSERT INTO pembayaran_hutang (id_toko, id_hutang, id_dompet, nominal, tanggal_bayar, catatan)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          req.user.store_id,
          debt.id,
          walletId,
          payAmount,
          pDate,
          note ? String(note).trim() : null,
        ]
      );

      await conn.query(
        'UPDATE hutang_piutang SET sisa_nominal = ?, status = ? WHERE id = ? AND id_toko = ?',
        [nextRemaining, nextStatus, debt.id, req.user.store_id]
      );

      // Update wallet balance & record matching cash transaction
      const txType = isReceivable ? 'in' : 'out';
      const walletDelta = isReceivable ? payAmount : -payAmount;

      await conn.query(
        'UPDATE dompet SET saldo = saldo + ? WHERE id = ? AND id_toko = ?',
        [walletDelta, walletId, req.user.store_id]
      );

      const targetCategoryName = isReceivable ? 'Penerimaan Piutang' : 'Pembayaran Hutang';
      const [catRows] = await conn.query(
        'SELECT id FROM kategori WHERE id_toko = ? AND tipe = ? AND nama = ? LIMIT 1',
        [req.user.store_id, txType, targetCategoryName]
      );

      const txDesc = `${isReceivable ? 'Terima Piutang' : 'Bayar Hutang'}: ${debt.contact_name}${
        note ? ` (${String(note).trim()})` : ''
      }`;

      await conn.query(
        `INSERT INTO transaksi
         (id_toko, id_dompet, id_kategori, id_pengguna, tipe, nominal, keterangan, tanggal_transaksi)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.store_id,
          walletId,
          catRows[0]?.id || null,
          req.user.id,
          txType,
          payAmount,
          txDesc,
          pDate,
        ]
      );

      await logAudit({
        conn,
        storeId: req.user.store_id,
        userId: req.user.id,
        action: 'DEBT_PAYMENT_RECORDED',
        entityType: 'debt',
        entityId: debt.id,
        details: {
          amount: payAmount,
          remaining: nextRemaining,
          status: nextStatus,
          wallet: walletRows[0].name,
        },
      });

      return { nextRemaining, nextStatus };
    });

    return res.json({
      success: true,
      message:
        outcome.nextStatus === 'paid'
          ? 'Kasbon lunas dan transaksi kas otomatis tercatat!'
          : 'Cicilan berhasil dicatat dan saldo dompet diperbarui.',
      ...outcome,
    });
  } catch (error) {
    console.error('payDebt error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Gagal mencatat pembayaran kasbon.',
    });
  }
}

export async function deleteDebt(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query(
      'DELETE FROM hutang_piutang WHERE id = ? AND id_toko = ?',
      [id, req.user.store_id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Catatan kasbon tidak ditemukan.' });
    }

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'DEBT_DELETED',
      entityType: 'debt',
      entityId: Number(id),
    });

    return res.json({ success: true, message: 'Catatan kasbon berhasil dihapus.' });
  } catch (error) {
    console.error('deleteDebt error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus kasbon.' });
  }
}
