import pool, { withTransaction } from '../config/basisData.js';
import { logAudit } from '../utils/audit.js';
import { saveUploadedFile } from '../utils/penyimpanan.js';

export async function getStoreProfile(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, nama AS name, url_logo AS logo_url, alamat AS address, telepon AS phone, mata_uang AS currency, diperbarui_pada AS updated_at FROM toko WHERE id = ? LIMIT 1',
      [req.user.store_id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Profil toko tidak ditemukan.' });
    }

    return res.json({ success: true, store: rows[0] });
  } catch (error) {
    console.error('getStoreProfile error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat profil toko.' });
  }
}

export async function updateStoreProfile(req, res) {
  try {
    const { name, address, phone, currency } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama toko wajib diisi.' });
    }

    const [currentRows] = await pool.query(
      'SELECT url_logo AS logo_url FROM toko WHERE id = ? LIMIT 1',
      [req.user.store_id]
    );
    if (!currentRows.length) {
      return res.status(404).json({ success: false, message: 'Toko tidak ditemukan.' });
    }

    const nextLogoUrl = req.file
      ? await saveUploadedFile(req.file, 'logos', req.user.store_id)
      : currentRows[0].logo_url;

    await pool.query(
      `UPDATE toko
       SET nama = ?, url_logo = ?, alamat = ?, telepon = ?, mata_uang = ?
       WHERE id = ?`,
      [
        String(name).trim(),
        nextLogoUrl,
        address ? String(address).trim() : null,
        phone ? String(phone).trim() : null,
        currency ? String(currency).trim().toUpperCase() : 'IDR',
        req.user.store_id,
      ]
    );

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'STORE_UPDATED',
      entityType: 'store',
      entityId: req.user.store_id,
      details: { name: String(name).trim(), hasNewLogo: Boolean(req.file) },
    });

    const [updated] = await pool.query(
      'SELECT id, nama AS name, url_logo AS logo_url, alamat AS address, telepon AS phone, mata_uang AS currency, diperbarui_pada AS updated_at FROM toko WHERE id = ?',
      [req.user.store_id]
    );

    return res.json({
      success: true,
      message: 'Profil & branding toko berhasil diperbarui.',
      store: updated[0],
    });
  } catch (error) {
    console.error('updateStoreProfile error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui profil toko.' });
  }
}

function isoDaysAgo(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function isoDaysFromNow(daysAhead) {
  return isoDaysAgo(-daysAhead);
}

export async function seedDemoData(req, res) {
  try {
    const storeId = req.user.store_id;
    const userId = req.user.id;

    await withTransaction(async (conn) => {
      // 1. Ensure wallets exist
      const [existingWallets] = await conn.query(
        'SELECT id, nama AS name, tipe AS type, saldo AS balance FROM dompet WHERE id_toko = ?',
        [storeId]
      );
      let cashWalletId = existingWallets.find((w) => w.type === 'cash')?.id;
      let bankWalletId = existingWallets.find((w) => w.type === 'bank')?.id;
      let ewalletId = existingWallets.find((w) => w.type === 'ewallet')?.id;

      if (!cashWalletId) {
        const [ins] = await conn.query(
          'INSERT INTO dompet (id_toko, nama, tipe, saldo) VALUES (?, ?, ?, ?)',
          [storeId, 'Kas Tunai', 'cash', 0]
        );
        cashWalletId = ins.insertId;
      }
      if (!bankWalletId) {
        const [ins] = await conn.query(
          'INSERT INTO dompet (id_toko, nama, tipe, saldo) VALUES (?, ?, ?, ?)',
          [storeId, 'BCA Bisnis', 'bank', 0]
        );
        bankWalletId = ins.insertId;
      }
      if (!ewalletId) {
        const [ins] = await conn.query(
          'INSERT INTO dompet (id_toko, nama, tipe, saldo) VALUES (?, ?, ?, ?)',
          [storeId, 'QRIS Toko', 'ewallet', 0]
        );
        ewalletId = ins.insertId;
      }

      // 2. Fetch categories
      const [cats] = await conn.query(
        'SELECT id, nama AS name, tipe AS type FROM kategori WHERE id_toko = ?',
        [storeId]
      );
      const findCat = (keyword, type) =>
        cats.find((c) => c.type === type && c.name.toLowerCase().includes(keyword))?.id ||
        cats.find((c) => c.type === type)?.id ||
        null;

      const catPenjualan = findCat('penjualan', 'in');
      const catJasa = findCat('jasa', 'in');
      const catModal = findCat('modal', 'in');
      const catBahan = findCat('bahan', 'out');
      const catOps = findCat('operasional', 'out');
      const catGaji = findCat('gaji', 'out');
      const catSewa = findCat('sewa', 'out');

      // 3. Seed Contacts if empty
      const [existingContacts] = await conn.query(
        'SELECT id FROM kontak WHERE id_toko = ?',
        [storeId]
      );
      if (!existingContacts.length) {
        const sampleContacts = [
          ['Ibu Sari (Reseller)', 'customer', '081234567891', 'ibu.sari@contoh.id', 'Jl. Dago No. 14, Bandung', 'Pelanggan pesanan harian'],
          ['Warung Berkah', 'customer', '081398765432', null, 'Pasar Kosambi Blok B', 'Ambil 50 box per minggu'],
          ['CV Tepung Nusantara', 'supplier', '081122334455', 'sales@tepungnusantara.id', 'Kawasan Industri Cimahi', 'Pemasok tepung beras & kelapa'],
          ['Toko Kemasan Jaya', 'supplier', '085611223344', null, 'Jl. Cibadak No. 88', 'Dus kemasan & kertas minyak'],
        ];
        for (const c of sampleContacts) {
          await conn.query(
            'INSERT INTO kontak (id_toko, nama, tipe, telepon, email, alamat, catatan) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [storeId, ...c]
          );
        }
      }

      // 4. Seed Transactions across last 5 months + this month
      const [existingTx] = await conn.query(
        `SELECT id, id_toko AS store_id, id_dompet AS wallet_id, id_dompet_tujuan AS to_wallet_id,
                id_kategori AS category_id, id_pengguna AS user_id, tipe AS type, nominal AS amount,
                keterangan AS description, url_nota AS receipt_url,
                DATE_FORMAT(tanggal_transaksi, '%Y-%m-%d') AS transaction_date, dibuat_pada AS created_at
         FROM transaksi WHERE id_toko = ?`,
        [storeId]
      );

      if (!existingTx.length) {
        const sampleTxs = [
          // Historical months for trend chart
          { wid: bankWalletId, cid: catModal, type: 'in', amount: 8000000, desc: 'Saldo Modal Kerja Awal', date: isoDaysAgo(140) },
          { wid: cashWalletId, cid: catPenjualan, type: 'in', amount: 4200000, desc: 'Rekap Penjualan Surabi Bulan Lalu-4', date: isoDaysAgo(125) },
          { wid: bankWalletId, cid: catBahan, type: 'out', amount: 1850000, desc: 'Belanja Tepung & Santan Bulanan', date: isoDaysAgo(120) },
          { wid: cashWalletId, cid: catPenjualan, type: 'in', amount: 5100000, desc: 'Rekap Penjualan Surabi & Katering', date: isoDaysAgo(95) },
          { wid: bankWalletId, cid: catBahan, type: 'out', amount: 2100000, desc: 'Stok Bahan Baku & Topping', date: isoDaysAgo(92) },
          { wid: bankWalletId, cid: catSewa, type: 'out', amount: 1200000, desc: 'Sewa Kios & Gas LPG', date: isoDaysAgo(90) },
          { wid: ewalletId, cid: catPenjualan, type: 'in', amount: 5850000, desc: 'Penjualan QRIS & GoFood/GrabFood', date: isoDaysAgo(65) },
          { wid: cashWalletId, cid: catGaji, type: 'out', amount: 1800000, desc: 'Upah 2 Pegawai Dapur', date: isoDaysAgo(62) },
          { wid: bankWalletId, cid: catOps, type: 'out', amount: 750000, desc: 'Listrik, Air & Kemasan', date: isoDaysAgo(60) },
          { wid: cashWalletId, cid: catPenjualan, type: 'in', amount: 6400000, desc: 'Penjualan Toko & Pesanan Kantor', date: isoDaysAgo(34) },
          { wid: bankWalletId, cid: catBahan, type: 'out', amount: 2450000, desc: 'Belanja Bahan Baku CV Tepung Nusantara', date: isoDaysAgo(32) },
          // This month & recent days
          { wid: cashWalletId, cid: catPenjualan, type: 'in', amount: 2850000, desc: 'Penjualan Surabi Harian Pekan 1', date: isoDaysAgo(14) },
          { wid: ewalletId, cid: catPenjualan, type: 'in', amount: 2150000, desc: 'Penjualan QRIS Pelanggan', date: isoDaysAgo(10) },
          { wid: bankWalletId, cid: catBahan, type: 'out', amount: 1450000, desc: 'Beli Tepung Beras, Gula Aren & Keju', date: isoDaysAgo(8) },
          { wid: cashWalletId, cid: catOps, type: 'out', amount: 380000, desc: 'Token Listrik & Gas 12kg', date: isoDaysAgo(5) },
          { wid: bankWalletId, cid: catGaji, type: 'out', amount: 1200000, desc: 'Gaji Tim Kasir & Dapur', date: isoDaysAgo(3) },
          { wid: cashWalletId, cid: catJasa, type: 'in', amount: 950000, desc: 'Pesanan Snack Box Ibu Sari', date: isoDaysAgo(1) },
          { wid: ewalletId, cid: catPenjualan, type: 'in', amount: 680000, desc: 'Penjualan Hari Ini (QRIS)', date: isoDaysAgo(0) },
        ];

        const walletDeltas = new Map();
        for (const tx of sampleTxs) {
          await conn.query(
            `INSERT INTO transaksi (id_toko, id_dompet, id_kategori, id_pengguna, tipe, nominal, keterangan, tanggal_transaksi)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [storeId, tx.wid, tx.cid, userId, tx.type, tx.amount, tx.desc, tx.date]
          );
          const cur = walletDeltas.get(tx.wid) || 0;
          walletDeltas.set(tx.wid, cur + (tx.type === 'in' ? tx.amount : -tx.amount));
        }

        // Wallet transfer example
        await conn.query(
          `INSERT INTO transaksi (id_toko, id_dompet, id_dompet_tujuan, id_kategori, id_pengguna, tipe, nominal, keterangan, tanggal_transaksi)
           VALUES (?, ?, ?, NULL, ?, 'transfer', ?, ?, ?)`,
          [storeId, cashWalletId, bankWalletId, userId, 1500000, 'Setor tunai hasil jualan ke BCA Bisnis', isoDaysAgo(2)]
        );
        walletDeltas.set(cashWalletId, (walletDeltas.get(cashWalletId) || 0) - 1500000);
        walletDeltas.set(bankWalletId, (walletDeltas.get(bankWalletId) || 0) + 1500000);

        for (const [wid, delta] of walletDeltas.entries()) {
          await conn.query(
            'UPDATE dompet SET saldo = saldo + ? WHERE id = ? AND id_toko = ?',
            [delta, wid, storeId]
          );
        }
      }

      // 5. Seed Debts if empty
      const [existingDebts] = await conn.query(
        'SELECT id FROM hutang_piutang WHERE id_toko = ?',
        [storeId]
      );
      if (!existingDebts.length) {
        const [d1] = await conn.query(
          `INSERT INTO hutang_piutang (id_toko, tipe, nama_kontak, telepon_kontak, total_nominal, sisa_nominal, jatuh_tempo, status, keterangan)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'unpaid', ?)`,
          [storeId, 'receivable', 'Ibu Sari (Reseller)', '081234567891', 750000, 750000, isoDaysFromNow(7), 'Pesanan 60 box Surabi Kinca']
        );
        // Record partial payment on d1 so progress bar is visible
        await conn.query(
          `INSERT INTO pembayaran_hutang (id_toko, id_hutang, id_dompet, nominal, tanggal_bayar, catatan)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [storeId, d1.insertId, cashWalletId, 300000, isoDaysAgo(2), 'DP 40% pesanan']
        );
        await conn.query(
          'UPDATE hutang_piutang SET sisa_nominal = ?, status = ? WHERE id = ? AND id_toko = ?',
          [450000, 'partial', d1.insertId, storeId]
        );

        await conn.query(
          `INSERT INTO hutang_piutang (id_toko, tipe, nama_kontak, telepon_kontak, total_nominal, sisa_nominal, jatuh_tempo, status, keterangan)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'unpaid', ?)`,
          [storeId, 'receivable', 'Warung Berkah', '081398765432', 420000, 420000, isoDaysAgo(5), 'Titip jual minggu ke-2']
        );

        await conn.query(
          `INSERT INTO hutang_piutang (id_toko, tipe, nama_kontak, telepon_kontak, total_nominal, sisa_nominal, jatuh_tempo, status, keterangan)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'unpaid', ?)`,
          [storeId, 'payable', 'CV Tepung Nusantara', '081122334455', 1100000, 1100000, isoDaysFromNow(10), 'Tempo bahan tepung 10 karung']
        );
      }

      // 6. Seed Budgets & Recurring Bills if empty
      const now = new Date();
      const month = now.getMonth() + 1;
      const year = now.getFullYear();
      const [existingBudgets] = await conn.query(
        'SELECT id FROM anggaran WHERE id_toko = ?',
        [storeId]
      );
      if (!existingBudgets.length) {
        if (catBahan) {
          await conn.query(
            `INSERT INTO anggaran (id_toko, id_kategori, batas_nominal, bulan, tahun)
             VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE batas_nominal = VALUES(batas_nominal)`,
            [storeId, catBahan, 3000000, month, year]
          );
        }
        if (catOps) {
          await conn.query(
            `INSERT INTO anggaran (id_toko, id_kategori, batas_nominal, bulan, tahun)
             VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE batas_nominal = VALUES(batas_nominal)`,
            [storeId, catOps, 1000000, month, year]
          );
        }
      }

      const [existingBills] = await conn.query(
        'SELECT id FROM tagihan_rutin WHERE id_toko = ?',
        [storeId]
      );
      if (!existingBills.length) {
        await conn.query(
          'INSERT INTO tagihan_rutin (id_toko, judul, nominal, tanggal_jatuh_tempo, aktif) VALUES (?, ?, ?, ?, 1)',
          [storeId, 'Listrik PLN & Air Toko', 450000, 20]
        );
        await conn.query(
          'INSERT INTO tagihan_rutin (id_toko, judul, nominal, tanggal_jatuh_tempo, aktif) VALUES (?, ?, ?, ?, 1)',
          [storeId, 'Sewa Ruko / Kios Bulanan', 1500000, 5]
        );
      }

      await logAudit({
        conn,
        storeId,
        userId,
        action: 'DEMO_DATA_SEEDED',
        entityType: 'store',
        entityId: storeId,
        details: { note: 'Data contoh UMKM KasUs berhasil diisi' },
      });
    });

    return res.status(201).json({
      success: true,
      message: 'Data contoh UMKM berhasil ditambahkan! Jelajahi grafik & laporan sekarang.',
    });
  } catch (error) {
    console.error('seedDemoData error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengisi data contoh.' });
  }
}
