import bcrypt from 'bcryptjs';
import { withRead, withTransaction } from '../config/basisData.js';
import { sanitizeUser } from '../middleware/autentikasi.js';
import { handleControllerError, HttpError } from '../utils/helpers.js';

const VALID_MODULES = ['KAS', 'POS', 'BANK_SAMPAH'];

function normalizeModules(izin, role) {
  if (role === 'ADMIN') return [...VALID_MODULES];
  if (!Array.isArray(izin)) return [];
  return [...new Set(izin.filter((m) => VALID_MODULES.includes(m)))];
}

export async function listUsers(_req, res) {
  try {
    const users = await withRead((tx) => tx.getAll('users', {}, { orderBy: 'id', orderDir: 'ASC' }));
    return res.json({ success: true, data: users.map(sanitizeUser) });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memuat daftar pengguna.');
  }
}

export async function createUser(req, res) {
  try {
    const { nama, username, email, password, no_hp, role = 'PENDAMPING_ADMIN', izin_modul = [], status_aktif = true } = req.body;
    if (!nama || !username || !password) {
      throw new HttpError(400, 'Nama, username, dan kata sandi wajib diisi.');
    }
    if (String(password).length < 6) {
      throw new HttpError(400, 'Kata sandi minimal 6 karakter.');
    }
    if (!['ADMIN', 'PENDAMPING_ADMIN'].includes(role)) {
      throw new HttpError(400, 'Role harus ADMIN atau PENDAMPING_ADMIN.');
    }

    const created = await withTransaction(async (tx) => {
      const existing = await tx.getAll('users');
      const uname = String(username).trim().toLowerCase();
      const mail = email ? String(email).trim().toLowerCase() : null;
      if (existing.some((u) => String(u.username).toLowerCase() === uname)) {
        throw new HttpError(400, 'Username sudah digunakan.');
      }
      if (mail && existing.some((u) => u.email && String(u.email).toLowerCase() === mail)) {
        throw new HttpError(400, 'Email sudah digunakan.');
      }

      const password_hash = await bcrypt.hash(String(password), 10);
      return tx.insert('users', {
        nama: String(nama).trim(),
        username: uname,
        email: mail,
        password_hash,
        no_hp: no_hp ? String(no_hp).trim() : '',
        role,
        izin_modul: normalizeModules(izin_modul, role),
        status_aktif: Boolean(status_aktif),
      });
    });

    return res.status(201).json({ success: true, data: sanitizeUser(created), message: 'Akun pengurus berhasil dibuat.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal membuat akun pengurus.');
  }
}

export async function updateUser(req, res) {
  try {
    const id = Number(req.params.id);
    const { nama, username, email, password, no_hp, role, izin_modul, status_aktif } = req.body;

    const updated = await withTransaction(async (tx) => {
      const target = await tx.getById('users', id);
      if (!target) throw new HttpError(404, 'Akun pengurus tidak ditemukan.');

      if (target.id === req.user.id && status_aktif === false) {
        throw new HttpError(400, 'Tidak dapat menonaktifkan akun Anda sendiri.');
      }

      const existing = await tx.getAll('users');
      const nextRole = role && ['ADMIN', 'PENDAMPING_ADMIN'].includes(role) ? role : target.role;
      const uname = username ? String(username).trim().toLowerCase() : target.username;
      const mail = email !== undefined ? (email ? String(email).trim().toLowerCase() : null) : target.email;

      if (existing.some((u) => u.id !== id && String(u.username).toLowerCase() === uname)) {
        throw new HttpError(400, 'Username sudah digunakan akun lain.');
      }
      if (mail && existing.some((u) => u.id !== id && u.email && String(u.email).toLowerCase() === mail)) {
        throw new HttpError(400, 'Email sudah digunakan akun lain.');
      }

      const patch = {
        nama: nama !== undefined ? String(nama).trim() : target.nama,
        username: uname,
        email: mail,
        no_hp: no_hp !== undefined ? String(no_hp).trim() : target.no_hp,
        role: nextRole,
        izin_modul: izin_modul !== undefined ? normalizeModules(izin_modul, nextRole) : normalizeModules(target.izin_modul, nextRole),
        status_aktif: status_aktif !== undefined ? Boolean(status_aktif) : Boolean(target.status_aktif),
      };

      if (password && String(password).trim().length > 0) {
        if (String(password).length < 6) {
          throw new HttpError(400, 'Kata sandi baru minimal 6 karakter.');
        }
        patch.password_hash = await bcrypt.hash(String(password), 10);
      }

      return tx.updateById('users', id, patch);
    });

    return res.json({ success: true, data: sanitizeUser(updated), message: 'Akun pengurus berhasil diperbarui.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memperbarui akun pengurus.');
  }
}
