import jwt from 'jsonwebtoken';
import { withRead } from '../config/basisData.js';

const JWT_SECRET = process.env.JWT_SECRET || 'bumi_hade_secret_key_2026';

export function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export function signResetToken(userId, codeHash) {
  return jwt.sign(
    {
      id: Number(userId),
      codeHash,
      purpose: 'reset_password',
    },
    JWT_SECRET,
    { expiresIn: '15m' }
  );
}

export function verifyResetToken(token) {
  try {
    const decoded = jwt.verify(String(token || ''), JWT_SECRET);
    if (decoded?.purpose !== 'reset_password' || !decoded?.id || !decoded?.codeHash) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function sanitizeUser(u) {
  if (!u) return null;
  const { password_hash: _pw, ...rest } = u;
  return {
    ...rest,
    izin_modul: Array.isArray(rest.izin_modul) ? rest.izin_modul : [],
    status_aktif: Boolean(rest.status_aktif),
  };
}

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ success: false, message: 'Token autentikasi tidak ditemukan.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await withRead((tx) => tx.getById('akun', decoded.id));
    if (!user) {
      return res.status(401).json({ success: false, message: 'Akun pengguna tidak ditemukan.' });
    }
    if (!user.status_aktif) {
      return res.status(403).json({ success: false, message: 'Akun Anda sedang dinonaktifkan oleh Admin.' });
    }

    req.user = sanitizeUser(user);
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Sesi login tidak valid atau telah kedaluwarsa.' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ success: false, message: 'Akses ditolak. Hanya ADMIN utama yang diizinkan.' });
  }
  return next();
}

export function requireModule(...allowedModules) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Belum terautentikasi.' });
    }
    if (req.user.role === 'ADMIN') {
      return next();
    }
    const userModules = Array.isArray(req.user.izin_modul) ? req.user.izin_modul : [];
    const hasAccess = allowedModules.some((m) => userModules.includes(m));
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: `Anda tidak memiliki izin akses untuk modul: ${allowedModules.join(' / ')}.`,
      });
    }
    return next();
  };
}
