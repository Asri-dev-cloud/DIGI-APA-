import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { withRead, withTransaction } from '../config/basisData.js';
import { sanitizeUser, signResetToken, signToken, verifyResetToken } from '../middleware/autentikasi.js';
import { handleControllerError, HttpError } from '../utils/helpers.js';

export async function login(req, res) {
  try {
    const { identifier, username, email, password } = req.body;
    const loginId = String(identifier || username || email || '').trim().toLowerCase();
    if (!loginId || !password) {
      throw new HttpError(400, 'Username/email dan kata sandi wajib diisi.');
    }

    const users = await withRead((tx) => tx.getAll('akun'));
    const user = users.find(
      (u) =>
        String(u.username || '').toLowerCase() === loginId ||
        String(u.email || '').toLowerCase() === loginId
    );

    if (!user) {
      throw new HttpError(401, 'Akun anda belum terdaftar di SakuBumi.');
    }
    if (!user.status_aktif) {
      throw new HttpError(403, 'Akun Anda nonaktif. Hubungi Admin utama Bumi Hade.');
    }

    const match = await bcrypt.compare(String(password), user.password_hash);
    if (!match) {
      throw new HttpError(401, 'Kata sandi salah.');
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
    const { storeName, nama, email, password, no_hp = '', alamat_blok = '', kode_warga = '' } = req.body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanNama = String(nama || storeName || '').trim();
    const cleanHp = String(no_hp || '').trim();
    const cleanAlamat = String(alamat_blok || '').trim();
    const cleanKodeWarga = String(kode_warga || '').trim().toUpperCase();

    if (!cleanNama || !cleanEmail || !password || String(password).length < 6) {
      throw new HttpError(400, 'Nama lengkap, email, dan kata sandi (minimal 6 karakter) wajib diisi.');
    }

    const created = await withTransaction(async (tx) => {
      const existing = await tx.getAll('akun');
      if (existing.some((u) => u.email && String(u.email).toLowerCase() === cleanEmail)) {
        throw new HttpError(400, 'Email sudah terdaftar.');
      }

      let baseUsername = cleanEmail.split('@')[0].replace(/[^a-z0-9_]/gi, '').toLowerCase() || 'warga';
      let username = baseUsername;
      let suffix = 1;
      while (existing.some((u) => String(u.username).toLowerCase() === username)) {
        username = `${baseUsername}${suffix++}`;
      }

      const isFirstUser = existing.length === 0;
      let resolvedWargaId = null;

      if (!isFirstUser) {
        const wargaList = await tx.getAll('warga');
        if (cleanKodeWarga) {
          const foundWarga = wargaList.find(
            (w) => String(w.kode_warga || '').toUpperCase() === cleanKodeWarga
          );
          if (!foundWarga) {
            throw new HttpError(404, `Kode Warga ${cleanKodeWarga} tidak ditemukan. Kosongkan jika Anda warga baru.`);
          }
          if (existing.some((u) => Number(u.warga_id) === Number(foundWarga.id))) {
            throw new HttpError(400, `Kode Warga ${cleanKodeWarga} sudah terhubung dengan akun lain.`);
          }
          resolvedWargaId = foundWarga.id;
        } else {
          let maxSeq = 0;
          for (const w of wargaList) {
            const m = String(w.kode_warga || '').match(/^BH-(\d+)$/i);
            if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
          }
          const nextKode = `BH-${String(maxSeq + 1).padStart(3, '0')}`;
          const newWarga = await tx.insert('warga', {
            kode_warga: nextKode,
            nama_warga: cleanNama,
            alamat_blok: cleanAlamat,
            no_hp: cleanHp,
            saldo_bank_sampah: 0,
            status_aktif: true,
          });
          resolvedWargaId = newWarga.id;
        }
      }

      const password_hash = await bcrypt.hash(String(password), 10);
      return tx.insert('akun', {
        nama: cleanNama,
        username,
        email: cleanEmail,
        password_hash,
        no_hp: cleanHp,
        role: isFirstUser ? 'ADMIN' : 'WARGA',
        warga_id: resolvedWargaId,
        izin_modul: isFirstUser ? ['KAS', 'POS', 'BANK_SAMPAH'] : [],
        status_aktif: true,
      });
    });

    const token = signToken(created);
    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(created),
      message: created.role === 'WARGA' ? 'Akun warga SakuBumi berhasil dibuat!' : 'Akun admin berhasil dibuat!',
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
      const user = await tx.getById('akun', req.user.id);
      if (!user) throw new HttpError(404, 'Pengguna tidak ditemukan.');
      const match = await bcrypt.compare(String(old_password), user.password_hash);
      if (!match) throw new HttpError(400, 'Kata sandi lama tidak sesuai.');

      const password_hash = await bcrypt.hash(String(new_password), 10);
      await tx.updateById('akun', user.id, { password_hash });
    });

    return res.json({ success: true, message: 'Kata sandi berhasil diperbarui.' });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memperbarui kata sandi.');
  }
}

export async function forgotPassword(req, res) {
  try {
    const { identifier, email, last4Hp } = req.body || {};
    const loginId = String(identifier || email || '').trim().toLowerCase();
    const cleanLast4 = String(last4Hp || '').replace(/\D/g, '');

    if (!loginId) {
      throw new HttpError(400, 'Email atau username terdaftar wajib diisi.');
    }
    if (cleanLast4.length !== 4) {
      throw new HttpError(400, 'Masukkan 4 digit terakhir No. HP yang terdaftar.');
    }

    const { user, warga } = await withRead(async (tx) => {
      const users = await tx.getAll('akun');
      const found = users.find(
        (u) =>
          String(u.email || '').toLowerCase() === loginId ||
          String(u.username || '').toLowerCase() === loginId
      );
      if (!found) return { user: null, warga: null };
      const linkedWarga = found.warga_id ? await tx.getById('warga', found.warga_id) : null;
      return { user: found, warga: linkedWarga };
    });

    if (!user) {
      throw new HttpError(404, 'Akun dengan email/username tersebut tidak ditemukan.');
    }
    if (!user.status_aktif) {
      throw new HttpError(403, 'Akun Anda nonaktif. Hubungi Admin utama Bumi Hade.');
    }

    const rawPhone = String(user.no_hp || warga?.no_hp || '').replace(/\D/g, '');
    if (rawPhone.length < 4) {
      throw new HttpError(
        400,
        'Akun ini belum memiliki No. HP terdaftar. Hubungi Admin utama Bumi Hade untuk reset kata sandi.'
      );
    }
    if (rawPhone.slice(-4) !== cleanLast4) {
      throw new HttpError(400, '4 digit terakhir No. HP tidak cocok dengan data akun.');
    }

    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const resetToken = signResetToken(user.id, codeHash);

    return res.json({
      success: true,
      resetToken,
      devResetCode: code,
      message: 'Verifikasi berhasil! Masukkan kode 6 digit dan kata sandi baru Anda.',
    });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memproses permintaan pemulihan kata sandi.');
  }
}

export async function resetPassword(req, res) {
  try {
    const { resetToken, code, newPassword } = req.body || {};
    const cleanCode = String(code || '').trim();
    const cleanPass = String(newPassword || '');

    if (!resetToken) {
      throw new HttpError(400, 'Sesi pemulihan tidak valid. Silakan ulangi dari langkah awal.');
    }
    if (!/^\d{6}$/.test(cleanCode)) {
      throw new HttpError(400, 'Kode verifikasi harus 6 digit angka.');
    }
    if (cleanPass.length < 6) {
      throw new HttpError(400, 'Kata sandi baru minimal 6 karakter.');
    }

    const decoded = verifyResetToken(resetToken);
    if (!decoded) {
      throw new HttpError(400, 'Sesi pemulihan telah kedaluwarsa (maks. 15 menit). Silakan ulangi.');
    }

    const codeHash = crypto.createHash('sha256').update(cleanCode).digest('hex');
    if (codeHash !== decoded.codeHash) {
      throw new HttpError(400, 'Kode verifikasi 6 digit salah.');
    }

    await withTransaction(async (tx) => {
      const user = await tx.getById('akun', decoded.id);
      if (!user) throw new HttpError(404, 'Akun pengguna tidak ditemukan.');
      const password_hash = await bcrypt.hash(cleanPass, 10);
      await tx.updateById('akun', user.id, { password_hash });
    });

    return res.json({
      success: true,
      message: 'Kata sandi berhasil diperbarui! Silakan masuk dengan kata sandi baru.',
    });
  } catch (err) {
    return handleControllerError(res, err, 'Gagal memperbarui kata sandi.');
  }
}
