import pool, { withTransaction } from '../config/db.js';
import { logAudit } from '../utils/audit.js';

export async function listTransactions(req, res) {
  try {
    const { startDate, endDate, walletId, categoryId, type } = req.query;

    let sql = `
      SELECT t.id, t.store_id, t.wallet_id, t.to_wallet_id, t.category_id, t.user_id,
             t.type, t.amount, t.description, t.receipt_url,
             DATE_FORMAT(t.transaction_date, '%Y-%m-%d') AS transaction_date,
             t.created_at,
             w.name AS wallet_name,
             tw.name AS to_wallet_name,
             c.name AS category_name,
             u.name AS actor_name
      FROM transactions t
      JOIN wallets w ON w.id = t.wallet_id
      LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
      LEFT JOIN categories c ON c.id = t.category_id
      JOIN users u ON u.id = t.user_id
      WHERE t.store_id = ?
    `;
    const params = [req.user.store_id];

    if (startDate) {
      sql += ' AND t.transaction_date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      sql += ' AND t.transaction_date <= ?';
      params.push(endDate);
    }
    if (walletId) {
      sql += ' AND (t.wallet_id = ? OR t.to_wallet_id = ?)';
      params.push(walletId, walletId);
    }
    if (categoryId) {
      sql += ' AND t.category_id = ?';
      params.push(categoryId);
    }
    if (type && ['in', 'out', 'transfer'].includes(type)) {
      sql += ' AND t.type = ?';
      params.push(type);
    }

    sql += ' ORDER BY t.transaction_date DESC, t.id DESC LIMIT 250';

    const [transactions] = await pool.query(sql, params);
    return res.json({ success: true, transactions });
  } catch (error) {
    console.error('listTransactions error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat riwayat transaksi.' });
  }
}

export async function createTransaction(req, res) {
  try {
    const { walletId, categoryId, type, amount, description, transactionDate } = req.body || {};
    const numAmount = Number(amount);

    if (!['in', 'out'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Tipe transaksi harus "in" (Masuk) atau "out" (Keluar).',
      });
    }
    if (!walletId || !numAmount || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Dompet dan nominal transaksi (> 0) wajib diisi.',
      });
    }

    const txDate = transactionDate || new Date().toISOString().slice(0, 10);
    const receiptUrl = req.file ? `/uploads/receipts/${req.file.filename}` : null;

    const createdId = await withTransaction(async (conn) => {
      const [walletRows] = await conn.query(
        'SELECT id, name, balance FROM wallets WHERE id = ? AND store_id = ? FOR UPDATE',
        [walletId, req.user.store_id]
      );
      if (!walletRows.length) {
        const err = new Error('Dompet tidak ditemukan untuk toko Anda.');
        err.statusCode = 404;
        throw err;
      }

      if (categoryId) {
        const [catRows] = await conn.query(
          'SELECT id FROM categories WHERE id = ? AND store_id = ? LIMIT 1',
          [categoryId, req.user.store_id]
        );
        if (!catRows.length) {
          const err = new Error('Kategori tidak valid untuk toko Anda.');
          err.statusCode = 400;
          throw err;
        }
      }

      if (type === 'out' && Number(walletRows[0].balance) < numAmount) {
        const err = new Error(`Saldo ${walletRows[0].name} tidak mencukupi.`);
        err.statusCode = 400;
        throw err;
      }

      const delta = type === 'in' ? numAmount : -numAmount;
      await conn.query(
        'UPDATE wallets SET balance = balance + ? WHERE id = ? AND store_id = ?',
        [delta, walletId, req.user.store_id]
      );

      const [insert] = await conn.query(
        `INSERT INTO transactions
         (store_id, wallet_id, category_id, user_id, type, amount, description, receipt_url, transaction_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.store_id,
          walletId,
          categoryId || null,
          req.user.id,
          type,
          numAmount,
          description ? String(description).trim() : null,
          receiptUrl,
          txDate,
        ]
      );

      await logAudit({
        conn,
        storeId: req.user.store_id,
        userId: req.user.id,
        action: 'TRANSACTION_CREATED',
        entityType: 'transaction',
        entityId: insert.insertId,
        details: { type, amount: numAmount, wallet: walletRows[0].name },
      });

      return insert.insertId;
    });

    return res.status(201).json({
      success: true,
      message: 'Transaksi kas berhasil dicatat dan saldo dompet diperbarui.',
      transactionId: createdId,
    });
  } catch (error) {
    console.error('createTransaction error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Gagal mencatat transaksi.',
    });
  }
}

export async function updateTransaction(req, res) {
  try {
    const { id } = req.params;
    const { walletId, categoryId, type, amount, description, transactionDate } = req.body || {};
    const numAmount = Number(amount);

    if (!['in', 'out'].includes(type) || !walletId || !numAmount || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Data transaksi tidak valid.',
      });
    }

    await withTransaction(async (conn) => {
      const [existingRows] = await conn.query(
        'SELECT * FROM transactions WHERE id = ? AND store_id = ? FOR UPDATE',
        [id, req.user.store_id]
      );
      if (!existingRows.length) {
        const err = new Error('Transaksi tidak ditemukan.');
        err.statusCode = 404;
        throw err;
      }

      const oldTx = existingRows[0];
      if (oldTx.type === 'transfer') {
        const err = new Error('Transaksi transfer tidak dapat diedit secara langsung.');
        err.statusCode = 400;
        throw err;
      }

      // Reverse old wallet impact
      const reverseDelta = oldTx.type === 'in' ? -Number(oldTx.amount) : Number(oldTx.amount);
      await conn.query(
        'UPDATE wallets SET balance = balance + ? WHERE id = ? AND store_id = ?',
        [reverseDelta, oldTx.wallet_id, req.user.store_id]
      );

      // Lock & validate target wallet
      const [targetWallet] = await conn.query(
        'SELECT id, name, balance FROM wallets WHERE id = ? AND store_id = ? FOR UPDATE',
        [walletId, req.user.store_id]
      );
      if (!targetWallet.length) {
        const err = new Error('Dompet tujuan tidak ditemukan.');
        err.statusCode = 404;
        throw err;
      }
      if (type === 'out' && Number(targetWallet[0].balance) < numAmount) {
        const err = new Error(`Saldo ${targetWallet[0].name} tidak mencukupi.`);
        err.statusCode = 400;
        throw err;
      }

      const nextDelta = type === 'in' ? numAmount : -numAmount;
      await conn.query(
        'UPDATE wallets SET balance = balance + ? WHERE id = ? AND store_id = ?',
        [nextDelta, walletId, req.user.store_id]
      );

      const nextReceipt = req.file
        ? `/uploads/receipts/${req.file.filename}`
        : oldTx.receipt_url;

      await conn.query(
        `UPDATE transactions
         SET wallet_id = ?, category_id = ?, type = ?, amount = ?, description = ?,
             receipt_url = ?, transaction_date = ?
         WHERE id = ? AND store_id = ?`,
        [
          walletId,
          categoryId || null,
          type,
          numAmount,
          description ? String(description).trim() : null,
          nextReceipt,
          transactionDate || oldTx.transaction_date,
          id,
          req.user.store_id,
        ]
      );

      await logAudit({
        conn,
        storeId: req.user.store_id,
        userId: req.user.id,
        action: 'TRANSACTION_UPDATED',
        entityType: 'transaction',
        entityId: Number(id),
        details: { oldAmount: oldTx.amount, newAmount: numAmount, type },
      });
    });

    return res.json({
      success: true,
      message: 'Transaksi berhasil diperbarui.',
    });
  } catch (error) {
    console.error('updateTransaction error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Gagal memperbarui transaksi.',
    });
  }
}

export async function deleteTransaction(req, res) {
  try {
    const { id } = req.params;

    await withTransaction(async (conn) => {
      const [rows] = await conn.query(
        'SELECT * FROM transactions WHERE id = ? AND store_id = ? FOR UPDATE',
        [id, req.user.store_id]
      );
      if (!rows.length) {
        const err = new Error('Transaksi tidak ditemukan.');
        err.statusCode = 404;
        throw err;
      }

      const tx = rows[0];
      if (tx.type === 'transfer') {
        await conn.query(
          'UPDATE wallets SET balance = balance + ? WHERE id = ? AND store_id = ?',
          [tx.amount, tx.wallet_id, req.user.store_id]
        );
        if (tx.to_wallet_id) {
          await conn.query(
            'UPDATE wallets SET balance = balance - ? WHERE id = ? AND store_id = ?',
            [tx.amount, tx.to_wallet_id, req.user.store_id]
          );
        }
      } else {
        const reverseDelta = tx.type === 'in' ? -Number(tx.amount) : Number(tx.amount);
        await conn.query(
          'UPDATE wallets SET balance = balance + ? WHERE id = ? AND store_id = ?',
          [reverseDelta, tx.wallet_id, req.user.store_id]
        );
      }

      await conn.query('DELETE FROM transactions WHERE id = ? AND store_id = ?', [
        id,
        req.user.store_id,
      ]);

      await logAudit({
        conn,
        storeId: req.user.store_id,
        userId: req.user.id,
        action: 'TRANSACTION_DELETED',
        entityType: 'transaction',
        entityId: Number(id),
        details: { type: tx.type, amount: tx.amount, description: tx.description },
      });
    });

    return res.json({
      success: true,
      message: 'Transaksi dihapus dan saldo dompet telah dikembalikan.',
    });
  } catch (error) {
    console.error('deleteTransaction error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Gagal menghapus transaksi.',
    });
  }
}
