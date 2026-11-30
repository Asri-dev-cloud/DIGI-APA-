import pool, { withTransaction } from '../config/db.js';
import { logAudit } from '../utils/audit.js';

export async function listDebts(req, res) {
  try {
    const { type, status } = req.query;
    let sql = `
      SELECT id, store_id, type, contact_name, contact_phone,
             total_amount, remaining_amount,
             DATE_FORMAT(due_date, '%Y-%m-%d') AS due_date,
             status, description, created_at
      FROM debts
      WHERE store_id = ?
    `;
    const params = [req.user.store_id];

    if (type === 'receivable' || type === 'payable') {
      sql += ' AND type = ?';
      params.push(type);
    }
    if (status && ['unpaid', 'partial', 'paid'].includes(status)) {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ' ORDER BY FIELD(status, "unpaid", "partial", "paid"), due_date ASC, id DESC';

    const [debts] = await pool.query(sql, params);

    const [payments] = await pool.query(
      `SELECT dp.id, dp.debt_id, dp.wallet_id, dp.amount,
              DATE_FORMAT(dp.payment_date, '%Y-%m-%d') AS payment_date,
              dp.note, w.name AS wallet_name
       FROM debt_payments dp
       JOIN wallets w ON w.id = dp.wallet_id
       WHERE dp.store_id = ?
       ORDER BY dp.payment_date DESC, dp.id DESC`,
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
    if (!contactName || !String(contactName).trim() || !numTotal || numTotal <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Nama kontak dan nominal (> 0) wajib diisi.',
      });
    }

    const [insert] = await pool.query(
      `INSERT INTO debts
       (store_id, type, contact_name, contact_phone, total_amount, remaining_amount, due_date, status, description)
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

    const [rows] = await pool.query('SELECT * FROM debts WHERE id = ? AND store_id = ?', [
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

    if (!walletId || !payAmount || payAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Dompet dan nominal pembayaran (> 0) wajib diisi.',
      });
    }

    const pDate = paymentDate || new Date().toISOString().slice(0, 10);

    const outcome = await withTransaction(async (conn) => {
      const [debtRows] = await conn.query(
        'SELECT * FROM debts WHERE id = ? AND store_id = ? FOR UPDATE',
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
        'SELECT id, name, balance FROM wallets WHERE id = ? AND store_id = ? FOR UPDATE',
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
        `INSERT INTO debt_payments (store_id, debt_id, wallet_id, amount, payment_date, note)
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
        'UPDATE debts SET remaining_amount = ?, status = ? WHERE id = ? AND store_id = ?',
        [nextRemaining, nextStatus, debt.id, req.user.store_id]
      );

      // Update wallet balance & record matching cash transaction
      const txType = isReceivable ? 'in' : 'out';
      const walletDelta = isReceivable ? payAmount : -payAmount;

      await conn.query(
        'UPDATE wallets SET balance = balance + ? WHERE id = ? AND store_id = ?',
        [walletDelta, walletId, req.user.store_id]
      );

      const targetCategoryName = isReceivable ? 'Penerimaan Piutang' : 'Pembayaran Hutang';
      const [catRows] = await conn.query(
        'SELECT id FROM categories WHERE store_id = ? AND type = ? AND name = ? LIMIT 1',
        [req.user.store_id, txType, targetCategoryName]
      );

      const txDesc = `${isReceivable ? 'Terima Piutang' : 'Bayar Hutang'}: ${debt.contact_name}${
        note ? ` (${String(note).trim()})` : ''
      }`;

      await conn.query(
        `INSERT INTO transactions
         (store_id, wallet_id, category_id, user_id, type, amount, description, transaction_date)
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
      'DELETE FROM debts WHERE id = ? AND store_id = ?',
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
