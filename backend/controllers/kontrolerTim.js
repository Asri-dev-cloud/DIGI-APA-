import bcrypt from 'bcryptjs';
import pool from '../config/basisData.js';
import { logAudit } from '../utils/audit.js';

export async function listTeamMembers(req, res) {
  try {
    const [members] = await pool.query(
      `SELECT id, nama AS name, email, peran AS role, aktif AS is_active, dibuat_pada AS created_at
       FROM pengguna
       WHERE id_toko = ?
       ORDER BY CASE peran WHEN 'owner' THEN 1 ELSE 2 END, dibuat_pada ASC`,
      [req.user.store_id]
    );
    return res.json({ success: true, members });
  } catch (error) {
    console.error('listTeamMembers error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat daftar anggota tim.' });
  }
}

export async function addTeamMember(req, res) {
  try {
    const { name, email, password, role = 'staff' } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const pwd = typeof password === 'string' ? password : '';
    if (!name || !String(name).trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap dan alamat email yang valid wajib diisi.',
      });
    }
    if (pwd.length < 8 || !/[A-Za-z]/.test(pwd) || !/\d/.test(pwd)) {
      return res.status(400).json({
        success: false,
        message: 'Kata sandi minimal 8 karakter dan mengandung minimal 1 huruf serta 1 angka.',
      });
    }
    if (!['owner', 'staff'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Role tidak valid.' });
    }

    const [existing] = await pool.query('SELECT id FROM pengguna WHERE email = ? LIMIT 1', [
      normalizedEmail,
    ]);
    if (existing.length) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah digunakan oleh akun lain.',
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const [insert] = await pool.query(
      `INSERT INTO pengguna (id_toko, nama, email, kata_sandi_hash, peran, aktif)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [req.user.store_id, String(name).trim(), normalizedEmail, passwordHash, role]
    );

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'TEAM_MEMBER_ADDED',
      entityType: 'user',
      entityId: insert.insertId,
      details: { name: String(name).trim(), email: normalizedEmail, role },
    });

    return res.status(201).json({
      success: true,
      message: 'Anggota tim berhasil ditambahkan.',
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY' || error?.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Email sudah digunakan oleh akun lain.',
      });
    }
    console.error('addTeamMember error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan anggota tim.' });
  }
}

export async function updateTeamMember(req, res) {
  try {
    const { id } = req.params;
    const { role, isActive } = req.body || {};

    if (Number(id) === Number(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'Anda tidak dapat mengubah status akun Anda sendiri.',
      });
    }

    const [rows] = await pool.query(
      'SELECT id, peran AS role, aktif AS is_active FROM pengguna WHERE id = ? AND id_toko = ? LIMIT 1',
      [id, req.user.store_id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Anggota tidak ditemukan.' });
    }

    const nextRole = role && ['owner', 'staff'].includes(role) ? role : rows[0].role;
    const nextActive = typeof isActive === 'boolean' ? (isActive ? 1 : 0) : rows[0].is_active;

    await pool.query(
      'UPDATE pengguna SET peran = ?, aktif = ? WHERE id = ? AND id_toko = ?',
      [nextRole, nextActive, id, req.user.store_id]
    );

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'TEAM_MEMBER_UPDATED',
      entityType: 'user',
      entityId: Number(id),
      details: { role: nextRole, isActive: Boolean(nextActive) },
    });

    return res.json({ success: true, message: 'Data anggota tim diperbarui.' });
  } catch (error) {
    console.error('updateTeamMember error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui anggota tim.' });
  }
}

export async function listAuditLogs(req, res) {
  try {
    const [logs] = await pool.query(
      `SELECT a.id, a.aksi AS action, a.tipe_entitas AS entity_type, a.id_entitas AS entity_id,
              a.detail AS details, a.dibuat_pada AS created_at,
              u.nama AS actor_name, u.peran AS actor_role
       FROM log_audit a
       JOIN pengguna u ON u.id = a.id_pengguna
       WHERE a.id_toko = ?
       ORDER BY a.dibuat_pada DESC, a.id DESC
       LIMIT 100`,
      [req.user.store_id]
    );
    return res.json({ success: true, logs });
  } catch (error) {
    console.error('listAuditLogs error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat audit log.' });
  }
}
