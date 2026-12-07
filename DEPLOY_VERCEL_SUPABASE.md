-# Panduan Deploy ke Supabase & Vercel

Panduan singkat untuk men-deploy aplikasi **Digi Karya UMKM (Frontend + Backend)** menggunakan **Supabase** (Database PostgreSQL & Storage) dan **Vercel** (Hosting Frontend + Serverless API).

---

## 1. Setup Database di Supabase

1. Login ke [Supabase](https://supabase.com) lalu klik **New Project**.
2. Isi nama project, **Database Password** (simpan baik-baik), pilih region terdekat (mis. **Singapore**), lalu tunggu hingga project selesai dibuat.
3. Buka menu **SQL Editor** → **New query**.
4. Salin seluruh isi file `backend/sql/schema.postgres.sql`, tempel ke SQL Editor, lalu klik **Run** hingga muncul status **Success**.
5. Ambil **Connection String** database:
   - Buka **Project Settings** (ikon gerigi) → **Database**.
   - Pada bagian **Connection string**, pilih tab **URI** dan gunakan mode **Session pooler** atau **Transaction pooler** (disarankan untuk Vercel serverless).
   - Salin URL tersebut lalu ganti `[YOUR-PASSWORD]` dengan password database yang kamu buat di langkah 2.
   - Contoh:
     ```text
     postgresql://postgres.xxxx:PasswordKamu@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
     ```

---

## 2. Setup Upload Gambar (Opsional, Disarankan)

Agar upload **logo toko** dan **foto nota transaksi** tersimpan permanen di cloud:

1. Di Supabase, buka menu **Storage** → **New bucket**.
2. Beri nama bucket: `uploads`
3. Aktifkan centang **Public bucket**, lalu klik **Create bucket**.
4. Buka **Project Settings** → **API**, lalu catat:
   - **Project URL** → untuk `SUPABASE_URL`
   - **service_role** key (klik *Reveal*) → untuk `SUPABASE_SERVICE_ROLE_KEY`

---

## 3. Push Project ke GitHub

Pastikan file `.env` tidak ikut ter-upload (sudah aman di `.gitignore`). Jalankan di terminal root project:

```bash
git add .
git commit -m "Setup deploy Vercel dan Supabase"
git push origin main
```

---

## 4. Deploy ke Vercel

1. Login ke [Vercel](https://vercel.com) → klik **Add New...** → **Project**.
2. **Import** repository GitHub kamu.
3. Biarkan **Root Directory** tetap `.` (root), karena `vercel.json` di root sudah otomatis mengatur build `frontend` dan API `backend`.
4. Buka bagian **Environment Variables**, lalu tambahkan variabel berikut:

| Key | Value | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://postgres...` | Connection string dari Supabase |
| `DB_SSL` | `true` | Wajib untuk koneksi Supabase |
| `JWT_SECRET` | `isi_teks_acak_panjang` | Kunci rahasia token login |
| `JWT_EXPIRES_IN` | `7d` | Masa berlaku login |
| `CLIENT_URL` | `https://nama-app.vercel.app` | Ganti sesuai domain Vercel kamu |
| `SUPABASE_URL` | `https://xxxx.supabase.co` | *(Opsional)* Untuk upload file |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJhbGci...` | *(Opsional)* Service role key Supabase |
| `SUPABASE_STORAGE_BUCKET` | `uploads` | *(Opsional)* Nama bucket Storage |

> **Catatan:** `VITE_API_URL` **tidak perlu diisi** jika frontend dan backend dideploy bersama dalam 1 project Vercel ini (otomatis memakai `/api`).

5. Klik **Deploy** dan tunggu sampai selesai.
6. Setelah domain Vercel jadi (misalnya `https://umkm-kasus.vercel.app`), pastikan nilai `CLIENT_URL` di **Settings → Environment Variables** sesuai dengan domain tersebut, lalu lakukan **Redeploy** jika baru diubah.

---

## 5. Cek Hasil Deploy

1. Buka `https://domain-kamu.vercel.app/api/health` → harus muncul JSON `{ "success": true, ... }`.
2. Buka `https://domain-kamu.vercel.app` → coba **Daftar Akun / Login** dan buat transaksi untuk memastikan koneksi database Supabase berjalan normal.

---

## Troubleshooting Singkat

- **Error koneksi database / timeout:** Cek kembali `DATABASE_URL` (pastikan password benar dan tidak ada karakter `[` `]` tersisa) dan pastikan `DB_SSL=true`.
- **Error CORS di browser:** Pastikan `CLIENT_URL` sama persis dengan URL website Vercel kamu (tanpa `/` di akhir).
- **Gambar gagal tampil setelah upload:** Pastikan bucket `uploads` di Supabase Storage sudah diset **Public bucket**, dan `SUPABASE_URL` serta `SUPABASE_SERVICE_ROLE_KEY` sudah benar.
- **Lupa isi tabel di database:** Pastikan semua query di `backend/sql/schema.postgres.sql` sudah dijalankan di Supabase SQL Editor.
