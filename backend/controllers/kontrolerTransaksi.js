import pool, { withTransaction } from '../config/basisData.js';
import { logAudit } from '../utils/audit.js';
import { saveUploadedFile } from '../utils/penyimpanan.js';

export async function listTransactions(req, res) {
  try {
    const { startDate, endDate, walletId, categoryId, type } = req.query;

    let sql = `
      SELECT t.id, t.id_toko AS store_id, t.id_dompet AS wallet_id, t.id_dompet_tujuan AS to_wallet_id,
             t.id_kategori AS category_id, t.id_pengguna AS user_id,
             t.tipe AS type, t.nominal AS amount, t.keterangan AS description, t.url_nota AS receipt_url,
             DATE_FORMAT(t.tanggal_transaksi, '%Y-%m-%d') AS transaction_date,
             t.dibuat_pada AS created_at,
             w.nama AS wallet_name,
             tw.nama AS to_wallet_name,
             c.nama AS category_name,
             u.nama AS actor_name
      FROM transaksi t
      JOIN dompet w ON w.id = t.id_dompet
      LEFT JOIN dompet tw ON tw.id = t.id_dompet_tujuan
      LEFT JOIN kategori c ON c.id = t.id_kategori
      JOIN pengguna u ON u.id = t.id_pengguna
      WHERE t.id_toko = ?
    `;
    const params = [req.user.store_id];

    if (startDate) {
      sql += ' AND t.tanggal_transaksi >= ?';
      params.push(startDate);
    }
    if (endDate) {
      sql += ' AND t.tanggal_transaksi <= ?';
      params.push(endDate);
    }
    if (walletId) {
      sql += ' AND (t.id_dompet = ? OR t.id_dompet_tujuan = ?)';
      params.push(walletId, walletId);
    }
    if (categoryId) {
      sql += ' AND t.id_kategori = ?';
      params.push(categoryId);
    }
    if (type && ['in', 'out', 'transfer'].includes(type)) {
      sql += ' AND t.tipe = ?';
      params.push(type);
    }

    sql += ' ORDER BY t.tanggal_transaksi DESC, t.id DESC LIMIT 250';

    const [transactions] = await pool.query(sql, params);
    return res.json({ success: true, transactions });
  } catch (error) {
    console.error('listTransactions error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat riwayat transaksi.' });
  }
}

function resolveIsoDate(input, fallback = null) {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  return fallback || new Date().toISOString().slice(0, 10);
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
    if (!walletId || !Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Dompet dan nominal transaksi (> 0) wajib diisi.',
      });
    }

    const txDate = resolveIsoDate(transactionDate);
    const receiptUrl = req.file
      ? await saveUploadedFile(req.file, 'receipts', req.user.store_id)
      : null;

    const createdId = await withTransaction(async (conn) => {
      const [walletRows] = await conn.query(
        'SELECT id, nama AS name, saldo AS balance FROM dompet WHERE id = ? AND id_toko = ? FOR UPDATE',
        [walletId, req.user.store_id]
      );
      if (!walletRows.length) {
        const err = new Error('Dompet tidak ditemukan untuk toko Anda.');
        err.statusCode = 404;
        throw err;
      }

      if (categoryId) {
        const [catRows] = await conn.query(
          'SELECT id FROM kategori WHERE id = ? AND id_toko = ? LIMIT 1',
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
        'UPDATE dompet SET saldo = saldo + ? WHERE id = ? AND id_toko = ?',
        [delta, walletId, req.user.store_id]
      );

      const [insert] = await conn.query(
        `INSERT INTO transaksi
         (id_toko, id_dompet, id_kategori, id_pengguna, tipe, nominal, keterangan, url_nota, tanggal_transaksi)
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

    if (!['in', 'out'].includes(type) || !walletId || !Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Data transaksi tidak valid.',
      });
    }

    await withTransaction(async (conn) => {
      const [existingRows] = await conn.query(
        `SELECT id, id_toko AS store_id, id_dompet AS wallet_id, id_dompet_tujuan AS to_wallet_id,
                id_kategori AS category_id, id_pengguna AS user_id, tipe AS type, nominal AS amount,
                keterangan AS description, url_nota AS receipt_url,
                DATE_FORMAT(tanggal_transaksi, '%Y-%m-%d') AS transaction_date
         FROM transaksi WHERE id = ? AND id_toko = ? FOR UPDATE`,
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
        'UPDATE dompet SET saldo = saldo + ? WHERE id = ? AND id_toko = ?',
        [reverseDelta, oldTx.wallet_id, req.user.store_id]
      );

      // Lock & validate target wallet
      const [targetWallet] = await conn.query(
        'SELECT id, nama AS name, saldo AS balance FROM dompet WHERE id = ? AND id_toko = ? FOR UPDATE',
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

      if (categoryId) {
        const [catRows] = await conn.query(
          'SELECT id FROM kategori WHERE id = ? AND id_toko = ? LIMIT 1',
          [categoryId, req.user.store_id]
        );
        if (!catRows.length) {
          const err = new Error('Kategori tidak valid untuk toko Anda.');
          err.statusCode = 400;
          throw err;
        }
      }

      const nextDelta = type === 'in' ? numAmount : -numAmount;
      await conn.query(
        'UPDATE dompet SET saldo = saldo + ? WHERE id = ? AND id_toko = ?',
        [nextDelta, walletId, req.user.store_id]
      );

      const nextReceipt = req.file
        ? await saveUploadedFile(req.file, 'receipts', req.user.store_id)
        : oldTx.receipt_url;

      await conn.query(
        `UPDATE transaksi
         SET id_dompet = ?, id_kategori = ?, tipe = ?, nominal = ?, keterangan = ?,
             url_nota = ?, tanggal_transaksi = ?
         WHERE id = ? AND id_toko = ?`,
        [
          walletId,
          categoryId || null,
          type,
          numAmount,
          description ? String(description).trim() : null,
          nextReceipt,
          resolveIsoDate(transactionDate, oldTx.transaction_date),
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
        `SELECT id, id_toko AS store_id, id_dompet AS wallet_id, id_dompet_tujuan AS to_wallet_id,
                tipe AS type, nominal AS amount, keterangan AS description
         FROM transaksi WHERE id = ? AND id_toko = ? FOR UPDATE`,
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
          'UPDATE dompet SET saldo = saldo + ? WHERE id = ? AND id_toko = ?',
          [tx.amount, tx.wallet_id, req.user.store_id]
        );
        if (tx.to_wallet_id) {
          await conn.query(
            'UPDATE dompet SET saldo = saldo - ? WHERE id = ? AND id_toko = ?',
            [tx.amount, tx.to_wallet_id, req.user.store_id]
          );
        }
      } else {
        const reverseDelta = tx.type === 'in' ? -Number(tx.amount) : Number(tx.amount);
        await conn.query(
          'UPDATE dompet SET saldo = saldo + ? WHERE id = ? AND id_toko = ?',
          [reverseDelta, tx.wallet_id, req.user.store_id]
        );
      }

      try {
        await conn.query(
          'UPDATE keuangan_pribadi SET id_transaksi_terkait = NULL WHERE id_transaksi_terkait = ? AND id_toko = ?',
          [id, req.user.store_id]
        );
      } catch {
        // Ignore if keuangan_pribadi table has not been initialized yet
      }

      await conn.query('DELETE FROM transaksi WHERE id = ? AND id_toko = ?', [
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
