import pool from '../config/db.js';
import { logAudit } from '../utils/audit.js';

export async function listBudgets(req, res) {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const [rows] = await pool.query(
      `SELECT c.id AS category_id,
              c.name AS category_name,
              b.id AS budget_id,
              COALESCE(b.amount_limit, 0) AS amount_limit,
              COALESCE(SUM(t.amount), 0) AS spent_amount
       FROM categories c
       LEFT JOIN budgets b
         ON b.category_id = c.id
        AND b.store_id = c.store_id
        AND b.month = ?
        AND b.year = ?
       LEFT JOIN transactions t
         ON t.category_id = c.id
        AND t.store_id = c.store_id
        AND t.type = 'out'
        AND MONTH(t.transaction_date) = ?
        AND YEAR(t.transaction_date) = ?
       WHERE c.store_id = ? AND c.type = 'out'
       GROUP BY c.id, c.name, b.id, b.amount_limit
       ORDER BY c.name ASC`,
      [month, year, month, year, req.user.store_id]
    );

    const budgets = rows.map((r) => {
      const limit = Number(r.amount_limit || 0);
      const spent = Number(r.spent_amount || 0);
      const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      let health = 'unset';
      if (limit > 0) {
        if (percentage >= 100) health = 'red';
        else if (percentage >= 75) health = 'yellow';
        else health = 'green';
      }
      return { ...r, amount_limit: limit, spent_amount: spent, percentage, health };
    });

    return res.json({ success: true, month, year, budgets });
  } catch (error) {
    console.error('listBudgets error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat data anggaran.' });
  }
}

export async function upsertBudget(req, res) {
  try {
    const { categoryId, amountLimit, month, year } = req.body || {};
    const limit = Number(amountLimit);
    const m = Number(month);
    const y = Number(year);

    if (!categoryId || !limit || limit <= 0 || !m || !y) {
      return res.status(400).json({
        success: false,
        message: 'Kategori, batas nominal (> 0), bulan, dan tahun wajib diisi.',
      });
    }

    const [catRows] = await pool.query(
      'SELECT id, name FROM categories WHERE id = ? AND store_id = ? AND type = "out" LIMIT 1',
      [categoryId, req.user.store_id]
    );
    if (!catRows.length) {
      return res.status(404).json({
        success: false,
        message: 'Kategori pengeluaran tidak ditemukan.',
      });
    }

    await pool.query(
      `INSERT INTO budgets (store_id, category_id, amount_limit, month, year)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE amount_limit = VALUES(amount_limit)`,
      [req.user.store_id, categoryId, limit, m, y]
    );

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'BUDGET_UPSERTED',
      entityType: 'budget',
      entityId: Number(categoryId),
      details: { category: catRows[0].name, limit, month: m, year: y },
    });

    return res.json({
      success: true,
      message: `Anggaran kategori "${catRows[0].name}" berhasil disimpan.`,
    });
  } catch (error) {
    console.error('upsertBudget error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan anggaran.' });
  }
}

export async function listRecurringBills(req, res) {
  try {
    const [bills] = await pool.query(
      `SELECT id, store_id, title, amount, due_day, is_active, created_at
       FROM recurring_bills
       WHERE store_id = ?
       ORDER BY is_active DESC, due_day ASC`,
      [req.user.store_id]
    );

    const todayDay = new Date().getDate();
    const enriched = bills.map((b) => {
      const diff = b.due_day - todayDay;
      let urgency = 'upcoming';
      if (diff < 0) urgency = 'passed';
      else if (diff <= 5) urgency = 'soon';
      return { ...b, days_until_due: diff, urgency };
    });

    return res.json({ success: true, bills: enriched });
  } catch (error) {
    console.error('listRecurringBills error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat tagihan rutin.' });
  }
}

export async function createRecurringBill(req, res) {
  try {
    const { title, amount, dueDay } = req.body || {};
    const numAmount = Number(amount);
    const day = Number(dueDay);

    if (!title || !String(title).trim() || !numAmount || numAmount <= 0 || day < 1 || day > 31) {
      return res.status(400).json({
        success: false,
        message: 'Nama tagihan, nominal (> 0), dan tanggal jatuh tempo (1-31) wajib diisi.',
      });
    }

    const [insert] = await pool.query(
      `INSERT INTO recurring_bills (store_id, title, amount, due_day, is_active)
       VALUES (?, ?, ?, ?, 1)`,
      [req.user.store_id, String(title).trim(), numAmount, day]
    );

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'BILL_CREATED',
      entityType: 'recurring_bill',
      entityId: insert.insertId,
      details: { title: String(title).trim(), amount: numAmount, dueDay: day },
    });

    return res.status(201).json({
      success: true,
      message: 'Tagihan rutin berhasil ditambahkan.',
    });
  } catch (error) {
    console.error('createRecurringBill error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan tagihan rutin.' });
  }
}

export async function toggleRecurringBill(req, res) {
  try {
    const { id } = req.params;
    const { isActive } = req.body || {};

    const [result] = await pool.query(
      'UPDATE recurring_bills SET is_active = ? WHERE id = ? AND store_id = ?',
      [isActive ? 1 : 0, id, req.user.store_id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Tagihan rutin tidak ditemukan.' });
    }

    return res.json({ success: true, message: 'Status tagihan rutin diperbarui.' });
  } catch (error) {
    console.error('toggleRecurringBill error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengubah status tagihan.' });
  }
}

export async function deleteRecurringBill(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query(
      'DELETE FROM recurring_bills WHERE id = ? AND store_id = ?',
      [id, req.user.store_id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Tagihan rutin tidak ditemukan.' });
    }
    return res.json({ success: true, message: 'Tagihan rutin berhasil dihapus.' });
  } catch (error) {
    console.error('deleteRecurringBill error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus tagihan rutin.' });
  }
}
