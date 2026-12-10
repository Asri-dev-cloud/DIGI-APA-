import bcrypt from 'bcryptjs';
import { withRead, withTransaction } from '../config/basisData.js';
import { sanitizeUser, signToken } from '../middleware/autentikasi.js';
import { handleControllerError, HttpError } from '../utils/helpers.js';

export async function login(req, res) {
  try {
    const { identifier, username, email, password } = req.body;
    const loginId = String(identifier || username || email || '').trim().toLowerCase();
    if (!loginId || !password) {
      throw new HttpError(400, 'Username/email dan kata sandi wajib diisi.');
    }

    const users = await withRead((tx) => tx.getAll('users'));
    const user = users.find(
      (u) =>
        String(u.username || '').toLowerCase() === loginId ||
        String(u.email || '').toLowerCase() === loginId
    );

    if (!user) {
      throw new HttpError(401, 'Username/email atau kata sandi salah.');
    }
    if (!user.status_aktif) {
      throw new HttpError(403, 'Akun Anda nonaktif. Hubungi Admin utama Bumi Hade.');
    }

    const match = await bcrypt.compare(String(password), user.password_hash);
    if (!match) {
      throw new HttpError(401, 'Username/email atau kata sandi salah.');
    }

    const token = signToken(user);
    return res.json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal melakukan login.');
  }
}

export async function register(req, res) {
  try {
    const { storeName, nama, email, password } = req.body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanNama = String(nama || storeName || '').trim();
    if (!cleanNama || !cleanEmail || !password || String(password).length < 6) {
      throw new HttpError(400, 'Nama, email, dan kata sandi (minimal 6 karakter) wajib diisi.');
    }

    const created = await withTransaction(async (tx) => {
      const existing = await tx.getAll('users');
      if (existing.some((u) => u.email && String(u.email).toLowerCase() === cleanEmail)) {
        throw new HttpError(400, 'Email sudah terdaftar.');
      }

      let baseUsername = cleanEmail.split('@')[0].replace(/[^a-z0-9_]/gi, '').toLowerCase() || 'user';
      let username = baseUsername;
      let suffix = 1;
      while (existing.some((u) => String(u.username).toLowerCase() === username)) {
        username = `${baseUsername}${suffix++}`;
      }

      const password_hash = await bcrypt.hash(String(password), 10);
      return tx.insert('users', {
        nama: cleanNama,
        username,
        email: cleanEmail,
        password_hash,
        no_hp: '',
        role: existing.length === 0 ? 'ADMIN' : 'PENDAMPING_ADMIN',
        izin_modul: existing.length === 0 ? ['KAS', 'POS', 'BANK_SAMPAH'] : ['POS', 'BANK_SAMPAH'],
        status_aktif: true,
      });
    });

    const token = signToken(created);
    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(created),
      message: 'Akun berhasil dibuat!',
    });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal mendaftarkan akun.');
  }
}

export async function getMe(req, res) {
  return res.json({ success: true, user: req.user });
}

export async function updatePassword(req, res) {
  try {
    const { old_password, new_password } = req.body;
    if (!old_password || !new_password || String(new_password).length < 6) {
      throw new HttpError(400, 'Kata sandi lama wajib diisi dan kata sandi baru minimal 6 karakter.');
    }

    await withTransaction(async (tx) => {
      const user = await tx.getById('users', req.user.id);
      if (!user) throw new HttpError(404, 'Pengguna tidak ditemukan.');
      const match = await bcrypt.compare(String(old_password), user.password_hash);
      if (!match) throw new HttpError(400, 'Kata sandi lama tidak sesuai.');

      const password_hash = await bcrypt.hash(String(new_password), 10);
      await tx.updateById('users', user.id, { password_hash });
    });

    return res.json({ success: true, message: 'Kata sandi berhasil diperbarui.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memperbarui kata sandi.');
  }
}
