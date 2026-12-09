import jwt from 'jsonwebtoken';
import pool from '../config/basisData.js';

/**
 * Verifies JWT Bearer token and attaches req.user = { id, store_id, email, name, role }.
 * Ensures every subsequent controller scopes queries by req.user.store_id.
 */
export async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Akses ditolak. Token autentikasi tidak ditemukan.',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Akses ditolak. Token autentikasi tidak ditemukan.',
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'kasus_dev_jwt_secret_fallback'
    );

    const [rows] = await pool.query(
      'SELECT id, id_toko AS store_id, nama AS name, email, peran AS role, aktif AS is_active FROM pengguna WHERE id = ? AND id_toko = ? LIMIT 1',
      [decoded.id, decoded.store_id]
    );

    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({
        success: false,
        message: 'Akun tidak ditemukan atau telah dinonaktifkan.',
      });
    }

    req.user = {
      id: rows[0].id,
      store_id: rows[0].store_id,
      name: rows[0].name,
      email: rows[0].email,
      role: rows[0].role,
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.name === 'TokenExpiredError'
          ? 'Sesi Anda telah berakhir. Silakan masuk kembali.'
          : 'Token autentikasi tidak valid.',
    });
  }
}

/**
 * Role-based access control middleware (e.g., requireRole('owner')).
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Akses dibatasi. Fitur ini hanya tersedia untuk Owner toko.',
      });
    }
    return next();
  };
}
