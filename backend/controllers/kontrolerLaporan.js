import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../config/basisData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatRupiah(value) {
  return `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
}

async function fetchReportData(storeId, month, year) {
  const [storeRows] = await pool.query(
    'SELECT id, nama AS name, url_logo AS logo_url, alamat AS address, telepon AS phone, mata_uang AS currency FROM toko WHERE id = ? LIMIT 1',
    [storeId]
  );
  const store = storeRows[0] || {
    name: 'UMKM KasUs',
    address: '-',
    phone: '-',
    logo_url: null,
  };

  const [summaryRows] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN tipe = 'in' THEN nominal ELSE 0 END), 0) AS total_income,
       COALESCE(SUM(CASE WHEN tipe = 'out' THEN nominal ELSE 0 END), 0) AS total_expense,
       COALESCE(SUM(CASE WHEN tipe = 'transfer' THEN nominal ELSE 0 END), 0) AS total_transfer
     FROM transaksi
     WHERE id_toko = ?
       AND MONTH(tanggal_transaksi) = ?
       AND YEAR(tanggal_transaksi) = ?`,
    [storeId, month, year]
  );

  const totalIncome = Number(summaryRows[0]?.total_income || 0);
  const totalExpense = Number(summaryRows[0]?.total_expense || 0);
  const totalTransfer = Number(summaryRows[0]?.total_transfer || 0);
  const netProfit = totalIncome - totalExpense;

  const [categoryBreakdown] = await pool.query(
    `SELECT COALESCE(c.nama, 'Tanpa Kategori') AS category_name,
            t.tipe AS type,
            SUM(t.nominal) AS total
     FROM transaksi t
     LEFT JOIN kategori c ON c.id = t.id_kategori
     WHERE t.id_toko = ?
       AND t.tipe IN ('in', 'out')
       AND MONTH(t.tanggal_transaksi) = ?
       AND YEAR(t.tanggal_transaksi) = ?
     GROUP BY c.nama, t.tipe
     ORDER BY t.tipe ASC, total DESC`,
    [storeId, month, year]
  );

  const [transactions] = await pool.query(
    `SELECT DATE_FORMAT(t.tanggal_transaksi, '%Y-%m-%d') AS transaction_date,
            t.tipe AS type,
            t.nominal AS amount,
            t.keterangan AS description,
            w.nama AS wallet_name,
            COALESCE(c.nama, CASE WHEN t.tipe = 'transfer' THEN 'Transfer Dompet' ELSE 'Tanpa Kategori' END) AS category_name
     FROM transaksi t
     JOIN dompet w ON w.id = t.id_dompet
     LEFT JOIN kategori c ON c.id = t.id_kategori
     WHERE t.id_toko = ?
       AND MONTH(t.tanggal_transaksi) = ?
       AND YEAR(t.tanggal_transaksi) = ?
     ORDER BY t.tanggal_transaksi ASC, t.id ASC`,
    [storeId, month, year]
  );

  return {
    store,
    periodLabel: `${MONTH_NAMES[month - 1] || month} ${year}`,
    summary: {
      totalIncome,
      totalExpense,
      netProfit,
      totalTransfer,
    },
    categoryBreakdown,
    transactions,
  };
}

export async function getProfitLoss(req, res) {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const data = await fetchReportData(req.user.store_id, month, year);
    return res.json({
      success: true,
      month,
      year,
      ...data,
    });
  } catch (error) {
    console.error('getProfitLoss error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyusun laporan laba rugi.' });
  }
}

export async function exportReportPdf(req, res) {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const { store, periodLabel, summary, categoryBreakdown, transactions } =
      await fetchReportData(req.user.store_id, month, year);

    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    const filename = `Laporan-Keuangan-${store.name.replace(/\s+/g, '-')}-${month}-${year}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    doc.pipe(res);

    // ===== OFFICIAL WHITE-LABEL KOP SURAT =====
    let textStartX = 45;
    if (store.logo_url && store.logo_url.startsWith('/uploads/')) {
      const localLogoPath = path.join(__dirname, '..', store.logo_url);
      if (fs.existsSync(localLogoPath)) {
        try {
          doc.image(localLogoPath, 45, 42, { width: 52, height: 52 });
          textStartX = 110;
        } catch {
          // Ignore invalid image formats gracefully
        }
      }
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor('#1A1A1A')
      .text(store.name.toUpperCase(), textStartX, 44);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#555555')
      .text(store.address || 'Alamat belum diatur', textStartX, 66)
      .text(`Telp / WhatsApp: ${store.phone || '-'}`, textStartX, 80);

    doc
      .moveTo(45, 106)
      .lineTo(550, 106)
      .lineWidth(2)
      .strokeColor('#FF6B00')
      .stroke();

    // Title
    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor('#1A1A1A')
      .text(`LAPORAN LABA RUGI & ARUS KAS`, 45, 122);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#555555')
      .text(`Periode: ${periodLabel}  •  Catatan: Transaksi transfer antar dompet dikecualikan dari Laba Rugi.`, 45, 140);

    // Summary Box
    const boxTop = 165;
    doc.roundedRect(45, boxTop, 505, 68, 8).fillAndStroke('#FDFBF7', '#1A1A1A');

    doc.font('Helvetica').fontSize(9).fillColor('#666666').text('Total Pendapatan', 62, boxTop + 14);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#15803D').text(formatRupiah(summary.totalIncome), 62, boxTop + 30);

    doc.font('Helvetica').fontSize(9).fillColor('#666666').text('Total Pengeluaran', 230, boxTop + 14);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#DC2626').text(formatRupiah(summary.totalExpense), 230, boxTop + 30);

    doc.font('Helvetica').fontSize(9).fillColor('#666666').text('Laba / Rugi Bersih', 400, boxTop + 14);
    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor(summary.netProfit >= 0 ? '#FF6B00' : '#DC2626')
      .text(formatRupiah(summary.netProfit), 400, boxTop + 30);

    // Category Breakdown
    let y = 252;
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#1A1A1A').text('Ringkasan per Kategori', 45, y);
    y += 18;

    if (!categoryBreakdown.length) {
      doc.font('Helvetica').fontSize(9).fillColor('#666666').text('Belum ada transaksi pada periode ini.', 45, y);
      y += 18;
    } else {
      for (const item of categoryBreakdown) {
        if (y > 740) {
          doc.addPage();
          y = 50;
        }
        const label = `${item.type === 'in' ? '[Masuk]' : '[Keluar]'} ${item.category_name}`;
        doc.font('Helvetica').fontSize(9.5).fillColor('#1A1A1A').text(label, 50, y);
        doc
          .font('Helvetica-Bold')
          .fillColor(item.type === 'in' ? '#15803D' : '#DC2626')
          .text(formatRupiah(item.total), 400, y, { width: 145, align: 'right' });
        y += 16;
      }
    }

    // Transactions Ledger
    y += 12;
    if (y > 700) {
      doc.addPage();
      y = 50;
    }
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#1A1A1A').text('Rincian Mutasi Transaksi', 45, y);
    y += 18;

    const ledgerRows = transactions.filter((t) => t.type !== 'transfer');
    if (!ledgerRows.length) {
      doc.font('Helvetica').fontSize(9).fillColor('#666666').text('Tidak ada mutasi pemasukan/pengeluaran.', 45, y);
    } else {
      for (const tx of ledgerRows) {
        if (y > 760) {
          doc.addPage();
          y = 50;
        }
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor('#555555')
          .text(`${tx.transaction_date} | ${tx.wallet_name} | ${tx.category_name}`, 45, y, {
            width: 340,
          });
        doc
          .font('Helvetica-Bold')
          .fillColor(tx.type === 'in' ? '#15803D' : '#DC2626')
          .text(`${tx.type === 'in' ? '+' : '-'} ${formatRupiah(tx.amount)}`, 395, y, {
            width: 155,
            align: 'right',
          });
        if (tx.description) {
          y += 12;
          doc.font('Helvetica').fontSize(8).fillColor('#777777').text(tx.description, 52, y, {
            width: 340,
          });
        }
        y += 16;
      }
    }

    doc.end();
  } catch (error) {
    console.error('exportReportPdf error:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat laporan PDF.' });
  }
}

export async function exportReportExcel(req, res) {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const { store, periodLabel, summary, transactions } = await fetchReportData(
      req.user.store_id,
      month,
      year
    );

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Laporan Laba Rugi');

    // Official White-Label Kop Surat rows
    sheet.mergeCells('A1:F1');
    sheet.getCell('A1').value = store.name.toUpperCase();
    sheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1A1A1A' } };

    sheet.mergeCells('A2:F2');
    sheet.getCell('A2').value = `${store.address || '-'} | Telp: ${store.phone || '-'}`;
    sheet.getCell('A2').font = { size: 10, color: { argb: 'FF555555' } };

    sheet.mergeCells('A3:F3');
    sheet.getCell('A3').value = `LAPORAN KEUANGAN PERIODE ${periodLabel.toUpperCase()}`;
    sheet.getCell('A3').font = { bold: true, size: 11, color: { argb: 'FFFF6B00' } };

    sheet.addRow([]);
    sheet.addRow(['Total Pendapatan (Masuk)', summary.totalIncome]);
    sheet.addRow(['Total Pengeluaran (Keluar)', summary.totalExpense]);
    sheet.addRow(['Laba / Rugi Bersih', summary.netProfit]);
    sheet.addRow(['Catatan: Transfer antar dompet tidak dihitung ke Laba Rugi.', summary.totalTransfer]);
    sheet.addRow([]);

    const headerRow = sheet.addRow([
      'Tanggal',
      'Tipe',
      'Dompet',
      'Kategori',
      'Keterangan',
      'Nominal (IDR)',
    ]);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFF6B00' },
      };
    });

    for (const tx of transactions) {
      sheet.addRow([
        tx.transaction_date,
        tx.type === 'in' ? 'Masuk' : tx.type === 'out' ? 'Keluar' : 'Transfer',
        tx.wallet_name,
        tx.category_name,
        tx.description || '-',
        Number(tx.amount),
      ]);
    }

    sheet.columns = [
      { width: 14 },
      { width: 12 },
      { width: 20 },
      { width: 24 },
      { width: 32 },
      { width: 18 },
    ];

    const filename = `Laporan-Keuangan-${store.name.replace(/\s+/g, '-')}-${month}-${year}.xlsx`;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('exportReportExcel error:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat file Excel.' });
  }
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function toIsoDate(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getDateRangeBounds(range) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  if (range === 'today') {
    const today = toIsoDate(now);
    return { start: today, end: today, label: 'Hari Ini' };
  }
  if (range === 'this_quarter') {
    const qStartMonth = Math.floor(m / 3) * 3;
    const start = toIsoDate(new Date(y, qStartMonth, 1));
    const end = toIsoDate(new Date(y, qStartMonth + 3, 0));
    return { start, end, label: `Kuartal ${Math.floor(m / 3) + 1} ${y}` };
  }
  if (range === 'this_year') {
    return { start: `${y}-01-01`, end: `${y}-12-31`, label: `Tahun ${y}` };
  }
  const start = toIsoDate(new Date(y, m, 1));
  const end = toIsoDate(new Date(y, m + 1, 0));
  return { start, end, label: `${MONTH_NAMES[m]} ${y}`, day: d };
}

export async function getDashboardAnalytics(req, res) {
  try {
    const storeId = req.user.store_id;
    const range = req.query.range || 'this_month';
    const bounds = getDateRangeBounds(range);

    const [
      [storeRows],
      [wallets],
      [categories],
      [allTx],
      [budgets],
      [bills],
    ] = await Promise.all([
      pool.query('SELECT id, nama AS name, url_logo AS logo_url, alamat AS address, telepon AS phone, mata_uang AS currency FROM toko WHERE id = ? LIMIT 1', [storeId]),
      pool.query('SELECT id, nama AS name, tipe AS type, saldo AS balance FROM dompet WHERE id_toko = ?', [storeId]),
      pool.query('SELECT id, nama AS name, tipe AS type FROM kategori WHERE id_toko = ?', [storeId]),
      pool.query(
        `SELECT id, id_toko AS store_id, id_dompet AS wallet_id, id_dompet_tujuan AS to_wallet_id,
                id_kategori AS category_id, id_pengguna AS user_id, tipe AS type, nominal AS amount,
                keterangan AS description, url_nota AS receipt_url,
                DATE_FORMAT(tanggal_transaksi, '%Y-%m-%d') AS transaction_date, dibuat_pada AS created_at
         FROM transaksi WHERE id_toko = ?`,
        [storeId]
      ),
      pool.query('SELECT id FROM anggaran WHERE id_toko = ?', [storeId]),
      pool.query('SELECT id, id_toko AS store_id, judul AS title, nominal AS amount, tanggal_jatuh_tempo AS due_day, aktif AS is_active FROM tagihan_rutin WHERE id_toko = ?', [storeId]),
    ]);

    const store = storeRows[0] || {};
    const catMap = Object.fromEntries(categories.map((c) => [Number(c.id), c.name]));

    const inRange = allTx.filter(
      (t) => t.transaction_date >= bounds.start && t.transaction_date <= bounds.end
    );
    const totalIncome = inRange
      .filter((t) => t.type === 'in')
      .reduce((acc, t) => acc + Number(t.amount || 0), 0);
    const totalExpense = inRange
      .filter((t) => t.type === 'out')
      .reduce((acc, t) => acc + Number(t.amount || 0), 0);
    const totalTransfer = inRange
      .filter((t) => t.type === 'transfer')
      .reduce((acc, t) => acc + Number(t.amount || 0), 0);

    // 6-Month Cash Flow Trend
    const now = new Date();
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i -= 1) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yr = dt.getFullYear();
      const mo = dt.getMonth() + 1;
      const prefix = `${yr}-${String(mo).padStart(2, '0')}`;
      const monthTx = allTx.filter((t) => String(t.transaction_date).startsWith(prefix));
      const inc = monthTx.filter((t) => t.type === 'in').reduce((a, t) => a + Number(t.amount || 0), 0);
      const exp = monthTx.filter((t) => t.type === 'out').reduce((a, t) => a + Number(t.amount || 0), 0);
      monthlyTrend.push({
        key: prefix,
        label: `${SHORT_MONTHS[mo - 1]} ${String(yr).slice(-2)}`,
        income: inc,
        expense: exp,
        net: inc - exp,
      });
    }

    // 30-Day Daily Trend
    const dailyTrend = [];
    for (let i = 29; i >= 0; i -= 1) {
      const dt = new Date(now);
      dt.setDate(now.getDate() - i);
      const iso = toIsoDate(dt);
      const dayTx = allTx.filter((t) => t.transaction_date === iso);
      const inc = dayTx.filter((t) => t.type === 'in').reduce((a, t) => a + Number(t.amount || 0), 0);
      const exp = dayTx.filter((t) => t.type === 'out').reduce((a, t) => a + Number(t.amount || 0), 0);
      dailyTrend.push({
        date: iso,
        label: `${dt.getDate()} ${SHORT_MONTHS[dt.getMonth()]}`,
        income: inc,
        expense: exp,
      });
    }

    // Expense Composition Donut
    const expMap = new Map();
    for (const t of inRange.filter((x) => x.type === 'out')) {
      const cname = t.category_id ? catMap[Number(t.category_id)] || 'Lainnya' : 'Tanpa Kategori';
      expMap.set(cname, (expMap.get(cname) || 0) + Number(t.amount || 0));
    }
    const sortedExp = Array.from(expMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const topCategories = sortedExp.slice(0, 5);
    const othersSum = sortedExp.slice(5).reduce((a, x) => a + x.value, 0);
    if (othersSum > 0) {
      topCategories.push({ name: 'Lainnya', value: othersSum });
    }
    const expenseByCategory = topCategories.map((item) => ({
      ...item,
      percentage: totalExpense > 0 ? Math.round((item.value / totalExpense) * 100) : 0,
    }));

    // Onboarding status
    const hasProfile = Boolean(
      (store.logo_url && String(store.logo_url).trim()) ||
        (store.phone && store.phone !== '-' && store.address && store.address !== 'Indonesia')
    );
    const hasWallets = wallets.length >= 2;
    const hasTransactions = allTx.length > 0;
    const hasPlanning = budgets.length > 0 || bills.length > 0;
    const completedCount = [hasProfile, hasWallets, hasTransactions, hasPlanning].filter(Boolean).length;

    return res.json({
      success: true,
      range,
      periodLabel: bounds.label,
      summary: {
        totalIncome,
        totalExpense,
        netProfit: totalIncome - totalExpense,
        totalTransfer,
      },
      monthlyTrend,
      dailyTrend,
      expenseByCategory,
      onboarding: {
        hasProfile,
        hasWallets,
        hasTransactions,
        hasPlanning,
        completedCount,
        totalSteps: 4,
      },
    });
  } catch (error) {
    console.error('getDashboardAnalytics error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat analitik dashboard.' });
  }
}

export async function getCashFlowReport(req, res) {
  try {
    const storeId = req.user.store_id;
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const periodEnd = toIsoDate(new Date(year, month, 0));

    const [[storeRows], [wallets], [categories], [allTx]] = await Promise.all([
      pool.query('SELECT id, nama AS name, url_logo AS logo_url, alamat AS address, telepon AS phone, mata_uang AS currency FROM toko WHERE id = ? LIMIT 1', [storeId]),
      pool.query('SELECT id, nama AS name, tipe AS type, saldo AS balance FROM dompet WHERE id_toko = ?', [storeId]),
      pool.query('SELECT id, nama AS name, tipe AS type FROM kategori WHERE id_toko = ?', [storeId]),
      pool.query(
        `SELECT id, id_toko AS store_id, id_dompet AS wallet_id, id_dompet_tujuan AS to_wallet_id,
                id_kategori AS category_id, id_pengguna AS user_id, tipe AS type, nominal AS amount,
                keterangan AS description, url_nota AS receipt_url,
                DATE_FORMAT(tanggal_transaksi, '%Y-%m-%d') AS transaction_date, dibuat_pada AS created_at
         FROM transaksi WHERE id_toko = ?`,
        [storeId]
      ),
    ]);

    const store = storeRows[0] || { name: 'KasUs', address: '-', phone: '-' };
    const catMap = Object.fromEntries(categories.map((c) => [Number(c.id), c.name]));
    const periodTx = allTx.filter((t) => String(t.transaction_date).startsWith(prefix));

    const inflowsMap = new Map();
    const outflowsMap = new Map();
    let operatingIn = 0;
    let operatingOut = 0;
    let transferTotal = 0;
    let transferCount = 0;

    for (const t of periodTx) {
      const amt = Number(t.amount || 0);
      const cname = t.category_id ? catMap[Number(t.category_id)] || 'Tanpa Kategori' : 'Tanpa Kategori';
      if (t.type === 'in') {
        operatingIn += amt;
        inflowsMap.set(cname, (inflowsMap.get(cname) || 0) + amt);
      } else if (t.type === 'out') {
        operatingOut += amt;
        outflowsMap.set(cname, (outflowsMap.get(cname) || 0) + amt);
      } else if (t.type === 'transfer') {
        transferTotal += amt;
        transferCount += 1;
      }
    }

    const currentCashTotal = wallets.reduce((acc, w) => acc + Number(w.balance || 0), 0);
    const deltaAfterPeriodEnd = allTx
      .filter((t) => t.transaction_date > periodEnd)
      .reduce((acc, t) => {
        if (t.type === 'in') return acc + Number(t.amount || 0);
        if (t.type === 'out') return acc - Number(t.amount || 0);
        return acc;
      }, 0);

    const netOperating = operatingIn - operatingOut;
    const endingCash = currentCashTotal - deltaAfterPeriodEnd;
    const beginningCash = endingCash - netOperating;

    return res.json({
      success: true,
      store,
      month,
      year,
      periodLabel: `${MONTH_NAMES[month - 1] || month} ${year}`,
      operating: {
        inflows: Array.from(inflowsMap.entries()).map(([category_name, total]) => ({ category_name, total })).sort((a, b) => b.total - a.total),
        outflows: Array.from(outflowsMap.entries()).map(([category_name, total]) => ({ category_name, total })).sort((a, b) => b.total - a.total),
        totalIn: operatingIn,
        totalOut: operatingOut,
        netOperating,
      },
      transfers: {
        count: transferCount,
        total: transferTotal,
      },
      cashPosition: {
        beginningCash,
        netChange: netOperating,
        endingCash,
        wallets,
      },
    });
  } catch (error) {
    console.error('getCashFlowReport error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyusun laporan arus kas.' });
  }
}

export async function getCategoryLedger(req, res) {
  try {
    const storeId = req.user.store_id;
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();
    const filterCatId = req.query.categoryId ? Number(req.query.categoryId) : null;
    const prefix = `${year}-${String(month).padStart(2, '0')}`;

    const [[storeRows], [wallets], [categories], [allTx]] = await Promise.all([
      pool.query('SELECT id, nama AS name, url_logo AS logo_url, alamat AS address, telepon AS phone, mata_uang AS currency FROM toko WHERE id = ? LIMIT 1', [storeId]),
      pool.query('SELECT id, nama AS name FROM dompet WHERE id_toko = ?', [storeId]),
      pool.query('SELECT id, nama AS name, tipe AS type FROM kategori WHERE id_toko = ?', [storeId]),
      pool.query(
        `SELECT id, id_toko AS store_id, id_dompet AS wallet_id, id_dompet_tujuan AS to_wallet_id,
                id_kategori AS category_id, id_pengguna AS user_id, tipe AS type, nominal AS amount,
                keterangan AS description, url_nota AS receipt_url,
                DATE_FORMAT(tanggal_transaksi, '%Y-%m-%d') AS transaction_date, dibuat_pada AS created_at
         FROM transaksi WHERE id_toko = ?`,
        [storeId]
      ),
    ]);

    const store = storeRows[0] || { name: 'KasUs', address: '-', phone: '-' };
    const walletMap = Object.fromEntries(wallets.map((w) => [Number(w.id), w.name]));
    const catMap = Object.fromEntries(categories.map((c) => [Number(c.id), c]));

    const periodTx = allTx
      .filter((t) => {
        if (!String(t.transaction_date).startsWith(prefix)) return false;
        if (t.type === 'transfer') return false;
        if (filterCatId && Number(t.category_id) !== filterCatId) return false;
        return true;
      })
      .sort((a, b) => a.transaction_date.localeCompare(b.transaction_date) || a.id - b.id);

    const groupsMap = new Map();
    for (const t of periodTx) {
      const catObj = t.category_id ? catMap[Number(t.category_id)] : null;
      const key = catObj ? `cat-${catObj.id}` : `uncat-${t.type}`;
      if (!groupsMap.has(key)) {
        groupsMap.set(key, {
          category_id: catObj?.id || null,
          category_name: catObj?.name || 'Tanpa Kategori',
          type: t.type,
          total: 0,
          entries: [],
        });
      }
      const g = groupsMap.get(key);
      g.total += Number(t.amount || 0);
      g.entries.push({
        id: t.id,
        transaction_date: t.transaction_date,
        type: t.type,
        amount: Number(t.amount || 0),
        description: t.description || '-',
        wallet_name: walletMap[Number(t.wallet_id)] || 'Dompet',
      });
    }

    const groups = Array.from(groupsMap.values()).sort(
      (a, b) => a.type.localeCompare(b.type) || b.total - a.total
    );

    return res.json({
      success: true,
      store,
      month,
      year,
      periodLabel: `${MONTH_NAMES[month - 1] || month} ${year}`,
      categories,
      groups,
    });
  } catch (error) {
    console.error('getCategoryLedger error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyusun buku besar kategori.' });
  }
}

export async function getAgingReport(req, res) {
  try {
    const storeId = req.user.store_id;
    const [[storeRows], [debts]] = await Promise.all([
      pool.query('SELECT id, nama AS name, url_logo AS logo_url, alamat AS address, telepon AS phone, mata_uang AS currency FROM toko WHERE id = ? LIMIT 1', [storeId]),
      pool.query(
        `SELECT id, id_toko AS store_id, tipe AS type, nama_kontak AS contact_name, telepon_kontak AS contact_phone,
                total_nominal AS total_amount, sisa_nominal AS remaining_amount,
                DATE_FORMAT(jatuh_tempo, '%Y-%m-%d') AS due_date,
                status, keterangan AS description, dibuat_pada AS created_at
         FROM hutang_piutang WHERE id_toko = ?`,
        [storeId]
      ),
    ]);

    const store = storeRows[0] || { name: 'KasUs', address: '-', phone: '-' };
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const buildBuckets = (items) => {
      const buckets = {
        current: { label: 'Belum Jatuh Tempo', total: 0, items: [] },
        days_1_30: { label: 'Terlambat 1–30 Hari', total: 0, items: [] },
        days_31_60: { label: 'Terlambat 31–60 Hari', total: 0, items: [] },
        over_60: { label: 'Terlambat > 60 Hari', total: 0, items: [] },
      };

      for (const d of items) {
        if (d.status === 'paid' || Number(d.remaining_amount || 0) <= 0) continue;
        const rem = Number(d.remaining_amount || 0);
        let overdueDays = 0;
        if (d.due_date) {
          const due = new Date(`${d.due_date}T00:00:00`);
          overdueDays = Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
        }
        const enriched = { ...d, overdue_days: Math.max(0, overdueDays) };
        let key = 'current';
        if (overdueDays > 60) key = 'over_60';
        else if (overdueDays > 30) key = 'days_31_60';
        else if (overdueDays > 0) key = 'days_1_30';

        buckets[key].total += rem;
        buckets[key].items.push(enriched);
      }

      const grandTotal =
        buckets.current.total +
        buckets.days_1_30.total +
        buckets.days_31_60.total +
        buckets.over_60.total;

      return { buckets, grandTotal };
    };

    const receivable = buildBuckets(debts.filter((d) => d.type === 'receivable'));
    const payable = buildBuckets(debts.filter((d) => d.type === 'payable'));

    return res.json({
      success: true,
      store,
      asOfDate: toIsoDate(today),
      receivable,
      payable,
    });
  } catch (error) {
    console.error('getAgingReport error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyusun laporan umur piutang & hutang.' });
  }
}
