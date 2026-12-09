import pool from '../config/basisData.js';
import { logAudit } from '../utils/audit.js';

export async function listBudgets(req, res) {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const [rows] = await pool.query(
      `SELECT c.id AS category_id,
              c.nama AS category_name,
              b.id AS budget_id,
              COALESCE(b.batas_nominal, 0) AS amount_limit,
              COALESCE(SUM(t.nominal), 0) AS spent_amount
       FROM kategori c
       LEFT JOIN anggaran b
         ON b.id_kategori = c.id
        AND b.id_toko = c.id_toko
        AND b.bulan = ?
        AND b.tahun = ?
       LEFT JOIN transaksi t
         ON t.id_kategori = c.id
        AND t.id_toko = c.id_toko
        AND t.tipe = 'out'
        AND MONTH(t.tanggal_transaksi) = ?
        AND YEAR(t.tanggal_transaksi) = ?
       WHERE c.id_toko = ? AND c.tipe = 'out'
       GROUP BY c.id, c.nama, b.id, b.batas_nominal
       ORDER BY c.nama ASC`,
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

    if (
      !categoryId ||
      !Number.isFinite(limit) ||
      limit <= 0 ||
      !Number.isInteger(m) ||
      m < 1 ||
      m > 12 ||
      !Number.isInteger(y) ||
      y < 2000 ||
      y > 2100
    ) {
      return res.status(400).json({
        success: false,
        message: 'Kategori, batas nominal (> 0), bulan (1-12), dan tahun wajib diisi.',
      });
    }

    const [catRows] = await pool.query(
      "SELECT id, nama AS name FROM kategori WHERE id = ? AND id_toko = ? AND tipe = 'out' LIMIT 1",
      [categoryId, req.user.store_id]
    );
    if (!catRows.length) {
      return res.status(404).json({
        success: false,
        message: 'Kategori pengeluaran tidak ditemukan.',
      });
    }

    await pool.query(
      `INSERT INTO anggaran (id_toko, id_kategori, batas_nominal, bulan, tahun)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE batas_nominal = VALUES(batas_nominal)`,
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
      `SELECT id, id_toko AS store_id, judul AS title, nominal AS amount,
              tanggal_jatuh_tempo AS due_day, aktif AS is_active, dibuat_pada AS created_at
       FROM tagihan_rutin
       WHERE id_toko = ?
       ORDER BY aktif DESC, tanggal_jatuh_tempo ASC`,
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

    if (
      !title ||
      !String(title).trim() ||
      !Number.isFinite(numAmount) ||
      numAmount <= 0 ||
      !Number.isInteger(day) ||
      day < 1 ||
      day > 31
    ) {
      return res.status(400).json({
        success: false,
        message: 'Nama tagihan, nominal (> 0), dan tanggal jatuh tempo (1-31) wajib diisi.',
      });
    }

    const [insert] = await pool.query(
      `INSERT INTO tagihan_rutin (id_toko, judul, nominal, tanggal_jatuh_tempo, aktif)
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
      'UPDATE tagihan_rutin SET aktif = ? WHERE id = ? AND id_toko = ?',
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
      'DELETE FROM tagihan_rutin WHERE id = ? AND id_toko = ?',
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
