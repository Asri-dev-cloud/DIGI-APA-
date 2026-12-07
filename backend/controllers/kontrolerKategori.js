import pool from '../config/basisData.js';
import { logAudit } from '../utils/audit.js';

const CATEGORY_COLS =
  'id, id_toko AS store_id, nama AS name, tipe AS type, bawaan AS is_default, dibuat_pada AS created_at';

export async function listCategories(req, res) {
  try {
    const { type } = req.query;
    let sql = `SELECT ${CATEGORY_COLS}
               FROM kategori
               WHERE id_toko = ?`;
    const params = [req.user.store_id];

    if (type === 'in' || type === 'out') {
      sql += ' AND tipe = ?';
      params.push(type);
    }

    sql += ' ORDER BY tipe ASC, bawaan DESC, nama ASC';

    const [categories] = await pool.query(sql, params);
    return res.json({ success: true, categories });
  } catch (error) {
    console.error('listCategories error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat kategori.' });
  }
}

export async function createCategory(req, res) {
  try {
    const { name, type } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi.' });
    }
    if (!['in', 'out'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Tipe kategori harus "in" atau "out".' });
    }

    const [insert] = await pool.query(
      'INSERT INTO kategori (id_toko, nama, tipe, bawaan) VALUES (?, ?, ?, 0)',
      [req.user.store_id, String(name).trim(), type]
    );

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'CATEGORY_CREATED',
      entityType: 'category',
      entityId: insert.insertId,
      details: { name: String(name).trim(), type },
    });

    const [rows] = await pool.query(`SELECT ${CATEGORY_COLS} FROM kategori WHERE id = ? AND id_toko = ?`, [
      insert.insertId,
      req.user.store_id,
    ]);

    return res.status(201).json({
      success: true,
      message: 'Kategori berhasil ditambahkan.',
      category: rows[0],
    });
  } catch (error) {
    console.error('createCategory error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan kategori.' });
  }
}

export async function updateCategory(req, res) {
  try {
    const { id } = req.params;
    const { name, type } = req.body || {};
    if (!name || !String(name).trim() || !['in', 'out'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Nama dan tipe kategori tidak valid.' });
    }

    const [result] = await pool.query(
      'UPDATE kategori SET nama = ?, tipe = ? WHERE id = ? AND id_toko = ?',
      [String(name).trim(), type, id, req.user.store_id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan.' });
    }

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'CATEGORY_UPDATED',
      entityType: 'category',
      entityId: Number(id),
      details: { name: String(name).trim(), type },
    });

    const [rows] = await pool.query(`SELECT ${CATEGORY_COLS} FROM kategori WHERE id = ? AND id_toko = ?`, [
      id,
      req.user.store_id,
    ]);

    return res.json({
      success: true,
      message: 'Kategori berhasil diperbarui.',
      category: rows[0],
    });
  } catch (error) {
    console.error('updateCategory error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui kategori.' });
  }
}

export async function deleteCategory(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query(
      'DELETE FROM kategori WHERE id = ? AND id_toko = ?',
      [id, req.user.store_id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan.' });
    }

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'CATEGORY_DELETED',
      entityType: 'category',
      entityId: Number(id),
    });

    return res.json({ success: true, message: 'Kategori berhasil dihapus.' });
  } catch (error) {
    console.error('deleteCategory error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus kategori.' });
  }
}
