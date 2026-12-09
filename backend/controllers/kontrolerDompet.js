import pool, { withTransaction } from '../config/basisData.js';
import { logAudit } from '../utils/audit.js';

const WALLET_COLS =
  'id, id_toko AS store_id, nama AS name, tipe AS type, saldo AS balance, dibuat_pada AS created_at';

export async function listWallets(req, res) {
  try {
    const [wallets] = await pool.query(
      `SELECT ${WALLET_COLS}
       FROM dompet
       WHERE id_toko = ?
       ORDER BY dibuat_pada ASC`,
      [req.user.store_id]
    );

    const totalBalance = wallets.reduce((acc, w) => acc + Number(w.balance || 0), 0);

    return res.json({
      success: true,
      wallets,
      totalBalance,
    });
  } catch (error) {
    console.error('listWallets error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat daftar dompet.' });
  }
}

export async function createWallet(req, res) {
  try {
    const { name, type = 'cash', balance = 0 } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama dompet wajib diisi.' });
    }
    if (!['cash', 'bank', 'ewallet'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Tipe dompet tidak valid.' });
    }

    const initialBalance = balance === '' || balance === undefined || balance === null ? 0 : Number(balance);
    if (!Number.isFinite(initialBalance) || initialBalance < 0) {
      return res.status(400).json({ success: false, message: 'Saldo awal tidak valid atau bernilai negatif.' });
    }

    const [insert] = await pool.query(
      'INSERT INTO dompet (id_toko, nama, tipe, saldo) VALUES (?, ?, ?, ?)',
      [req.user.store_id, String(name).trim(), type, initialBalance]
    );

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'WALLET_CREATED',
      entityType: 'wallet',
      entityId: insert.insertId,
      details: { name: String(name).trim(), type, initialBalance },
    });

    const [rows] = await pool.query(`SELECT ${WALLET_COLS} FROM dompet WHERE id = ? AND id_toko = ?`, [
      insert.insertId,
      req.user.store_id,
    ]);

    return res.status(201).json({
      success: true,
      message: 'Dompet kas berhasil ditambahkan.',
      wallet: rows[0],
    });
  } catch (error) {
    console.error('createWallet error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan dompet.' });
  }
}

export async function updateWallet(req, res) {
  try {
    const { id } = req.params;
    const { name, type } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama dompet wajib diisi.' });
    }
    if (!['cash', 'bank', 'ewallet'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Tipe dompet tidak valid.' });
    }

    const [result] = await pool.query(
      'UPDATE dompet SET nama = ?, tipe = ? WHERE id = ? AND id_toko = ?',
      [String(name).trim(), type, id, req.user.store_id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Dompet tidak ditemukan.' });
    }

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'WALLET_UPDATED',
      entityType: 'wallet',
      entityId: Number(id),
      details: { name: String(name).trim(), type },
    });

    const [rows] = await pool.query(`SELECT ${WALLET_COLS} FROM dompet WHERE id = ? AND id_toko = ?`, [
      id,
      req.user.store_id,
    ]);

    return res.json({
      success: true,
      message: 'Dompet berhasil diperbarui.',
      wallet: rows[0],
    });
  } catch (error) {
    console.error('updateWallet error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui dompet.' });
  }
}

export async function deleteWallet(req, res) {
  try {
    const { id } = req.params;

    const [txRefs] = await pool.query(
      'SELECT id FROM transaksi WHERE (id_dompet = ? OR id_dompet_tujuan = ?) AND id_toko = ? LIMIT 1',
      [id, id, req.user.store_id]
    );
    if (txRefs.length) {
      return res.status(400).json({
        success: false,
        message: 'Dompet tidak dapat dihapus karena sudah memiliki riwayat transaksi.',
      });
    }

    const [result] = await pool.query(
      'DELETE FROM dompet WHERE id = ? AND id_toko = ?',
      [id, req.user.store_id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Dompet tidak ditemukan.' });
    }

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'WALLET_DELETED',
      entityType: 'wallet',
      entityId: Number(id),
    });

    return res.json({ success: true, message: 'Dompet berhasil dihapus.' });
  } catch (error) {
    console.error('deleteWallet error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus dompet.' });
  }
}

export async function transferBetweenWallets(req, res) {
  try {
    const { fromWalletId, toWalletId, amount, description, transactionDate } = req.body || {};
    const transferAmount = Number(amount);

    if (!fromWalletId || !toWalletId || Number(fromWalletId) === Number(toWalletId)) {
      return res.status(400).json({
        success: false,
        message: 'Pilih dompet asal dan dompet tujuan yang berbeda.',
      });
    }
    if (!Number.isFinite(transferAmount) || transferAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Nominal transfer harus lebih dari 0.',
      });
    }

    const txDate =
      typeof transactionDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(transactionDate.trim())
        ? transactionDate.trim()
        : new Date().toISOString().slice(0, 10);

    const txId = await withTransaction(async (conn) => {
      const [sourceRows] = await conn.query(
        'SELECT id, nama AS name, saldo AS balance FROM dompet WHERE id = ? AND id_toko = ? FOR UPDATE',
        [fromWalletId, req.user.store_id]
      );
      const [targetRows] = await conn.query(
        'SELECT id, nama AS name, saldo AS balance FROM dompet WHERE id = ? AND id_toko = ? FOR UPDATE',
        [toWalletId, req.user.store_id]
      );

      if (!sourceRows.length || !targetRows.length) {
        const err = new Error('Dompet asal atau tujuan tidak ditemukan.');
        err.statusCode = 404;
        throw err;
      }

      if (Number(sourceRows[0].balance) < transferAmount) {
        const err = new Error(`Saldo ${sourceRows[0].name} tidak mencukupi untuk transfer.`);
        err.statusCode = 400;
        throw err;
      }

      await conn.query('UPDATE dompet SET saldo = saldo - ? WHERE id = ? AND id_toko = ?', [
        transferAmount,
        fromWalletId,
        req.user.store_id,
      ]);
      await conn.query('UPDATE dompet SET saldo = saldo + ? WHERE id = ? AND id_toko = ?', [
        transferAmount,
        toWalletId,
        req.user.store_id,
      ]);

      const transferDesc =
        description && String(description).trim()
          ? String(description).trim()
          : `Transfer ${sourceRows[0].name} → ${targetRows[0].name}`;

      const [insertTx] = await conn.query(
        `INSERT INTO transaksi
         (id_toko, id_dompet, id_dompet_tujuan, id_kategori, id_pengguna, tipe, nominal, keterangan, tanggal_transaksi)
         VALUES (?, ?, ?, NULL, ?, 'transfer', ?, ?, ?)`,
        [
          req.user.store_id,
          fromWalletId,
          toWalletId,
          req.user.id,
          transferAmount,
          transferDesc,
          txDate,
        ]
      );

      await logAudit({
        conn,
        storeId: req.user.store_id,
        userId: req.user.id,
        action: 'WALLET_TRANSFER',
        entityType: 'transaction',
        entityId: insertTx.insertId,
        details: {
          from: sourceRows[0].name,
          to: targetRows[0].name,
          amount: transferAmount,
        },
      });

      return insertTx.insertId;
    });

    return res.status(201).json({
      success: true,
      message: 'Transfer antar dompet berhasil dicatat (tidak memengaruhi laba rugi).',
      transactionId: txId,
    });
  } catch (error) {
    console.error('transferBetweenWallets error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Gagal memproses transfer antar dompet.',
    });
  }
}

export async function getWalletMutations(req, res) {
  try {
    const wid = Number(req.params.id);
    const storeId = req.user.store_id;
    const { startDate, endDate } = req.query;

    const [walletRows] = await pool.query(
      `SELECT ${WALLET_COLS} FROM dompet WHERE id = ? AND id_toko = ?`,
      [wid, storeId]
    );
    if (!walletRows.length) {
      return res.status(404).json({ success: false, message: 'Dompet tidak ditemukan.' });
    }
    const wallet = walletRows[0];

    const [allTx] = await pool.query(
      `SELECT id, id_toko AS store_id, id_dompet AS wallet_id, id_dompet_tujuan AS to_wallet_id,
              id_kategori AS category_id, id_pengguna AS user_id, tipe AS type, nominal AS amount,
              keterangan AS description, url_nota AS receipt_url,
              DATE_FORMAT(tanggal_transaksi, '%Y-%m-%d') AS transaction_date, dibuat_pada AS created_at
       FROM transaksi WHERE id_toko = ?`,
      [storeId]
    );
    const [wallets] = await pool.query('SELECT id, nama AS name FROM dompet WHERE id_toko = ?', [storeId]);
    const [categories] = await pool.query('SELECT id, nama AS name FROM kategori WHERE id_toko = ?', [storeId]);

    const walletMap = Object.fromEntries(wallets.map((w) => [Number(w.id), w.name]));
    const catMap = Object.fromEntries(categories.map((c) => [Number(c.id), c.name]));

    const walletTxs = allTx
      .filter((t) => Number(t.wallet_id) === wid || Number(t.to_wallet_id) === wid)
      .sort((a, b) => a.transaction_date.localeCompare(b.transaction_date) || a.id - b.id);

    let netDeltaAll = 0;
    const entries = walletTxs.map((t) => {
      const amt = Number(t.amount || 0);
      let debit = 0;
      let credit = 0;
      if (t.type === 'in') {
        debit = amt;
      } else if (t.type === 'out') {
        credit = amt;
      } else if (t.type === 'transfer') {
        if (Number(t.to_wallet_id) === wid) debit = amt;
        if (Number(t.wallet_id) === wid) credit = amt;
      }
      netDeltaAll += debit - credit;
      return {
        ...t,
        debit,
        credit,
        wallet_name: walletMap[Number(t.wallet_id)] || 'Dompet',
        to_wallet_name: t.to_wallet_id ? walletMap[Number(t.to_wallet_id)] || 'Dompet' : null,
        category_name:
          catMap[Number(t.category_id)] || (t.type === 'transfer' ? 'Transfer Dompet' : 'Umum'),
      };
    });

    const initialAllTimeBalance = Number(wallet.balance || 0) - netDeltaAll;
    let running = initialAllTimeBalance;
    const withRunning = entries.map((e) => {
      running += e.debit - e.credit;
      return { ...e, running_balance: running };
    });

    let openingBalance = initialAllTimeBalance;
    const filtered = withRunning.filter((e) => {
      if (startDate && e.transaction_date < startDate) {
        openingBalance = e.running_balance;
        return false;
      }
      if (endDate && e.transaction_date > endDate) {
        return false;
      }
      return true;
    });

    const totalDebit = filtered.reduce((acc, e) => acc + e.debit, 0);
    const totalCredit = filtered.reduce((acc, e) => acc + e.credit, 0);
    const closingBalance = filtered.length
      ? filtered[filtered.length - 1].running_balance
      : openingBalance;

    return res.json({
      success: true,
      wallet,
      summary: {
        openingBalance,
        totalDebit,
        totalCredit,
        closingBalance,
      },
      mutations: filtered.reverse(),
    });
  } catch (error) {
    console.error('getWalletMutations error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat mutasi dompet.' });
  }
}
