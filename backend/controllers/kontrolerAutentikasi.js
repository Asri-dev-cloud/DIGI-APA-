import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import pool, { withTransaction } from '../config/basisData.js';
import { seedStoreDefaults } from '../utils/dataAwal.js';
import { sendPasswordRecoveryEmail } from '../utils/pengirimEmail.js';
import { logAudit } from '../utils/audit.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getJwtSecret() {
  return process.env.JWT_SECRET || 'kasus_dev_jwt_secret_fallback';
}

function validatePasswordStrength(password) {
  const pwd = typeof password === 'string' ? password : '';
  if (pwd.length < 8) {
    return 'Kata sandi minimal 8 karakter.';
  }
  if (!/[A-Za-z]/.test(pwd)) {
    return 'Kata sandi harus mengandung minimal 1 huruf.';
  }
  if (!/\d/.test(pwd)) {
    return 'Kata sandi harus mengandung minimal 1 angka.';
  }
  return null;
}

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      store_id: user.store_id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export async function register(req, res) {
  try {
    const { email, password, name, storeName } = req.body || {};

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || normalizedEmail.length > 160 || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: 'Format email tidak valid.' });
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    if (storeName !== undefined) {
      const trimmedStore = typeof storeName === 'string' ? storeName.trim() : '';
      if (trimmedStore.length < 2 || trimmedStore.length > 150) {
        return res.status(400).json({
          success: false,
          message: 'Nama usaha minimal 2 karakter dan maksimal 150 karakter.',
        });
      }
    }

    const [existing] = await pool.query('SELECT id FROM pengguna WHERE email = ? LIMIT 1', [
      normalizedEmail,
    ]);
    if (existing.length) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar. Silakan masuk ke akun Anda.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const ownerName =
      typeof name === 'string' && name.trim() ? name.trim().slice(0, 120) : normalizedEmail.split('@')[0];
    const resolvedStoreName =
      typeof storeName === 'string' && storeName.trim()
        ? storeName.trim()
        : `Toko ${ownerName}`;

    const result = await withTransaction(async (conn) => {
      const [storeInsert] = await conn.query(
        `INSERT INTO toko (nama, alamat, telepon) VALUES (?, ?, ?)`,
        [resolvedStoreName, 'Indonesia', '-']
      );
      const storeId = storeInsert.insertId;

      const [userInsert] = await conn.query(
        `INSERT INTO pengguna (id_toko, nama, email, kata_sandi_hash, peran, aktif)
         VALUES (?, ?, ?, ?, 'owner', 1)`,
        [storeId, ownerName, normalizedEmail, passwordHash]
      );
      const userId = userInsert.insertId;

      await seedStoreDefaults(conn, storeId);
      await logAudit({
        conn,
        storeId,
        userId,
        action: 'STORE_REGISTERED',
        entityType: 'store',
        entityId: storeId,
        details: { storeName: resolvedStoreName },
      });

      const [storeRows] = await conn.query(
        'SELECT id, nama AS name, url_logo AS logo_url, alamat AS address, telepon AS phone, mata_uang AS currency FROM toko WHERE id = ?',
        [storeId]
      );

      const user = {
        id: userId,
        store_id: storeId,
        name: ownerName,
        email: normalizedEmail,
        role: 'owner',
      };

      return { user, store: storeRows[0] };
    });

    const token = signToken(result.user);
    return res.status(201).json({
      success: true,
      message: 'Akun & toko UMKM berhasil dibuat!',
      token,
      user: result.user,
      store: result.store,
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY' || error?.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar. Silakan masuk ke akun Anda.',
      });
    }
    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server saat mendaftarkan akun.',
    });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: 'Masukkan alamat email yang valid.' });
    }
    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'Kata sandi wajib diisi.' });
    }
    const [rows] = await pool.query(
      `SELECT u.id, u.id_toko AS store_id, u.nama AS name, u.email, u.kata_sandi_hash AS password_hash,
              u.peran AS role, u.aktif AS is_active,
              s.nama AS store_name, s.url_logo AS logo_url, s.alamat AS address, s.telepon AS phone, s.mata_uang AS currency
       FROM pengguna u
       JOIN toko s ON s.id = u.id_toko
       WHERE u.email = ? LIMIT 1`,
      [normalizedEmail]
    );

    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const row = rows[0];
    if (!row.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda sedang dinonaktifkan oleh Owner toko.',
      });
    }

    const valid = await bcrypt.compare(String(password), row.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const user = {
      id: row.id,
      store_id: row.store_id,
      name: row.name,
      email: row.email,
      role: row.role,
    };

    const store = {
      id: row.store_id,
      name: row.store_name,
      logo_url: row.logo_url,
      address: row.address,
      phone: row.phone,
      currency: row.currency,
    };

    const token = signToken(user);
    return res.json({
      success: true,
      message: 'Selamat datang kembali!',
      token,
      user,
      store,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan saat masuk.' });
  }
}

export async function me(req, res) {
  try {
    const [stores] = await pool.query(
      'SELECT id, nama AS name, url_logo AS logo_url, alamat AS address, telepon AS phone, mata_uang AS currency FROM toko WHERE id = ? LIMIT 1',
      [req.user.store_id]
    );

    if (!stores.length) {
      return res.status(404).json({ success: false, message: 'Toko tidak ditemukan.' });
    }

    return res.json({
      success: true,
      user: req.user,
      store: stores[0],
    });
  } catch (error) {
    console.error('Me error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat sesi pengguna.' });
  }
}

export async function forgotPassword(req, res) {
  try {
    const { email } = req.body || {};
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: 'Masukkan email yang valid.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [users] = await pool.query('SELECT id FROM pengguna WHERE email = ? LIMIT 1', [
      normalizedEmail,
    ]);
    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: 'Email tidak ditemukan pada sistem.',
      });
    }

    const resetCode = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await pool.query(
      'UPDATE pengguna SET kode_reset = ?, kedaluwarsa_reset = ? WHERE id = ?',
      [resetCode, expiresAt, users[0].id]
    );

    const mailResult = await sendPasswordRecoveryEmail({
      to: normalizedEmail,
      resetCode,
    });

    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

    return res.json({
      success: true,
      message: 'Kode pemulihan password telah dikirim ke email Anda.',
      previewUrl: mailResult.previewUrl || undefined,
      devResetCode: !isProd ? resetCode : undefined,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memproses permintaan pemulihan password.',
    });
  }
}

export async function resetPassword(req, res) {
  try {
    const { email, code, newPassword } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedCode = typeof code === 'string' ? code.trim() : String(code || '').trim();

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail) || !/^\d{6}$/.test(trimmedCode)) {
      return res.status(400).json({
        success: false,
        message: 'Email dan kode verifikasi 6 digit wajib diisi.',
      });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }
    const [users] = await pool.query(
      'SELECT id, kode_reset AS reset_code, kedaluwarsa_reset AS reset_expires_at FROM pengguna WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );

    if (!users.length) {
      return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });
    }

    const user = users[0];
    if (
      !user.reset_code ||
      user.reset_code !== String(code).trim() ||
      !user.reset_expires_at ||
      new Date() > new Date(user.reset_expires_at)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Kode verifikasi salah atau sudah kedaluwarsa.',
      });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10);
    await pool.query(
      'UPDATE pengguna SET kata_sandi_hash = ?, kode_reset = NULL, kedaluwarsa_reset = NULL WHERE id = ?',
      [passwordHash, user.id]
    );

    return res.json({
      success: true,
      message: 'Password berhasil diperbarui! Silakan masuk kembali.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui password.' });
  }
}
