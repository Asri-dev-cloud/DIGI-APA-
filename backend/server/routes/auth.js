import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { authenticateToken } from '../middleware/auth.js';
import {
  findUserByEmail,
  findUserById,
  readUsers,
  writeUsers,
} from '../utils/userStore.js';
import { sendPasswordRecoveryEmail } from '../utils/mailer.js';

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signAuthToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 * Registers a new Digi Karya user and returns a signed JWT.
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body || {};

    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Format email tidak valid.',
      });
    }

    if (!password || String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal harus terdiri dari 8 karakter.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = findUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar. Silakan masuk ke akun Anda.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(String(password), salt);

    const displayName =
      name && String(name).trim()
        ? String(name).trim()
        : normalizedEmail.split('@')[0];

    const newUser = {
      id: crypto.randomUUID(),
      name: displayName,
      email: normalizedEmail,
      passwordHash,
      resetCode: null,
      resetTokenExpiresAt: null,
      createdAt: new Date().toISOString(),
    };

    const users = readUsers();
    users.push(newUser);
    writeUsers(users);

    const token = signAuthToken(newUser);

    return res.status(201).json({
      success: true,
      message: 'Akun Digi Karya berhasil dibuat!',
      token,
      user: sanitizeUser(newUser),
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat mendaftarkan akun.',
    });
  }
});

/**
 * POST /api/auth/login
 * Authenticates user credentials and returns a signed JWT.
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Masukkan alamat email yang valid.',
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password wajib diisi.',
      });
    }

    const user = findUserByEmail(String(email));
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah.',
      });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah.',
      });
    }

    const token = signAuthToken(user);

    return res.status(200).json({
      success: true,
      message: 'Selamat datang kembali di Digi Karya!',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat masuk.',
    });
  }
});

/**
 * POST /api/auth/forgot-password
 * Generates a 6-digit recovery code & token and dispatches an email via Nodemailer.
 */
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body || {};

    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Masukkan alamat email yang valid.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const users = readUsers();
    const userIndex = users.findIndex(
      (u) => u.email.toLowerCase() === normalizedEmail
    );

    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Email tidak ditemukan. Pastikan email sudah terdaftar.',
      });
    }

    const resetCode = String(crypto.randomInt(100000, 999999));
    const resetToken = jwt.sign(
      { id: users[userIndex].id, purpose: 'password-reset' },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    users[userIndex].resetCode = resetCode;
    users[userIndex].resetTokenExpiresAt = Date.now() + 15 * 60 * 1000;
    writeUsers(users);

    const mailResult = await sendPasswordRecoveryEmail({
      to: normalizedEmail,
      resetToken,
      resetCode,
    });

    return res.status(200).json({
      success: true,
      message:
        'Instruksi pemulihan password telah dikirim ke email Anda.',
      previewUrl: mailResult.previewUrl || undefined,
      // Exposed only in non-production for convenient local testing when SMTP is offline
      devResetCode:
        process.env.NODE_ENV !== 'production' ? resetCode : undefined,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memproses permintaan pemulihan password.',
    });
  }
});

/**
 * POST /api/auth/reset-password
 * Verifies the 6-digit recovery code and updates the user's password.
 */
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body || {};

    if (!email || !code || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email, kode verifikasi, dan password baru wajib diisi.',
      });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal harus 8 karakter.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const users = readUsers();
    const userIndex = users.findIndex(
      (u) => u.email.toLowerCase() === normalizedEmail
    );

    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Akun tidak ditemukan.',
      });
    }

    const user = users[userIndex];
    if (
      !user.resetCode ||
      user.resetCode !== String(code).trim() ||
      !user.resetTokenExpiresAt ||
      Date.now() > user.resetTokenExpiresAt
    ) {
      return res.status(400).json({
        success: false,
        message: 'Kode verifikasi salah atau sudah kedaluwarsa.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    users[userIndex].passwordHash = await bcrypt.hash(String(newPassword), salt);
    users[userIndex].resetCode = null;
    users[userIndex].resetTokenExpiresAt = null;
    writeUsers(users);

    return res.status(200).json({
      success: true,
      message: 'Password berhasil diperbarui! Silakan masuk dengan password baru.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui password.',
    });
  }
});

/**
 * GET /api/auth/me
 * Protected route to verify active JWT session and return user profile.
 */
router.get('/me', authenticateToken, (req, res) => {
  const user = findUserById(req.user.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'Pengguna tidak ditemukan.',
    });
  }

  return res.status(200).json({
    success: true,
    user: sanitizeUser(user),
    session: {
      issuedAt: req.user.iat ? new Date(req.user.iat * 1000).toISOString() : null,
      expiresAt: req.user.exp ? new Date(req.user.exp * 1000).toISOString() : null,
    },
  });
});

export default router;
