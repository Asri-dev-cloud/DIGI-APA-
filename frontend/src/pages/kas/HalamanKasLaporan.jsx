import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Download, FileSpreadsheet, FileText, ListOrdered, Printer, Recycle, Sprout } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import FilterDropdown from '../../components/FilterDropdown';
import KalenderInput from '../../components/KalenderInput';
import MobileScrollHint from '../../components/MobileScrollHint';

async function fetchLogoDataUrl() {
  try {
    const res = await fetch('/bh%201.png');
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result || '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

export default function HalamanKasLaporan() {
  const today = todayYmd();
  const [start, setStart] = useState(`${today.slice(0, 7)}-01`);
  const [end, setEnd] = useState(today);
  const [laporan, setLaporan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [activeSheet, setActiveSheet] = useState('pos'); // pos | bank_sampah | panen
  const reqIdRef = useRef(0);

  const rekapPanenPerItem = useMemo(() => {
    const hariList = laporan?.rincian_pendapatan_panen?.hari || [];
    const itemMap = new Map();
    for (const h of hariList) {
      for (const prod of h.produk || []) {
        const key = String(prod.nama_produk || 'Produk').trim();
        if (!itemMap.has(key)) {
          itemMap.set(key, {
            nama_produk: key,
            qtyMap: new Map(),
            total_berat_kg: 0,
            has_berat: false,
            transaksi_count: 0,
            total_nominal: 0,
            total_piutang: 0,
          });
        }
        const entry = itemMap.get(key);
        for (const it of prod.items || []) {
          const sat = String(it.satuan || '').trim() || 'pcs';
          entry.qtyMap.set(sat, (entry.qtyMap.get(sat) || 0) + Number(it.qty || 0));
          if (it.berat_kg !== null && it.berat_kg !== undefined && !Number.isNaN(Number(it.berat_kg))) {
            entry.total_berat_kg += Number(it.berat_kg);
            entry.has_berat = true;
          }
          entry.transaksi_count += 1;
          const sub = Number(it.subtotal || 0);
          entry.total_nominal += sub;
          if (it.status_bayar !== 'SUDAH_BAYAR') {
            entry.total_piutang += sub;
          }
        }
      }
    }
    return Array.from(itemMap.values())
      .map((item) => ({
        ...item,
        qty_label: Array.from(item.qtyMap.entries())
          .map(([sat, qty]) => `${Number(qty.toFixed(3))} ${sat}`)
          .join(', '),
        berat_label: item.has_berat ? `${Number(item.total_berat_kg.toFixed(3))} kg` : '-',
      }))
      .sort((a, b) => b.total_nominal - a.total_nominal);
  }, [laporan]);

  const handleDownloadExcel = async () => {
    if (!laporan || downloadingExcel) return;
    setDownloadingExcel(true);
    try {
      const res = await api.get('/kas/laporan/excel', {
        params: { start, end },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan-Bumi-Hade-${start}-${end}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('File Excel berhasil diunduh.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal mengunduh file Excel.'));
    } finally {
      setDownloadingExcel(false);
    }
  };

  const loadLaporan = async () => {
    const myId = ++reqIdRef.current;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/kas/laporan', { params: { start, end } });
      if (myId !== reqIdRef.current) return;
      setLaporan(res.data?.data || null);
    } catch (err) {
      if (myId !== reqIdRef.current) return;
      const msg = getApiErrorMessage(err, 'Gagal memuat laporan keuangan.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      if (myId === reqIdRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadLaporan();
  }, [start, end]);

  const handleDownloadWord = async () => {
    if (!laporan) return;
    try {
      const logoSrc = await fetchLogoDataUrl();
      const isBankSampah = activeSheet === 'bank_sampah';
      const lr = isBankSampah ? laporan.laba_rugi_bank_sampah : laporan.laba_rugi_pos;
      const arusList = isBankSampah ? (laporan.arus_kas_bank_sampah || []) : (laporan.arus_kas_pos || []);

      const pemasukanRows = (lr?.rincian_pemasukan || []).length
        ? lr.rincian_pemasukan
            .map((p) => `<tr><td>${p.kategori}</td><td style="text-align:right;color:#047857;">${formatRupiah(p.total)}</td></tr>`)
            .join('')
        : '<tr><td colspan="2" style="color:#64748b;">Tidak ada pemasukan.</td></tr>';

      const pengeluaranRows = (lr?.rincian_pengeluaran || []).length
        ? lr.rincian_pengeluaran
            .map((k) => `<tr><td>${k.kategori}</td><td style="text-align:right;color:#e11d48;">${formatRupiah(k.total)}</td></tr>`)
            .join('')
        : '<tr><td colspan="2" style="color:#64748b;">Tidak ada pengeluaran.</td></tr>';

      const arusKasRows = arusList
        .map(
          (a) => `
          <tr>
            <td><strong>${a.nama_akun}</strong> (${a.jenis})</td>
            <td style="text-align:right;color:#047857;">+${formatRupiah(a.masuk)}</td>
            <td style="text-align:right;color:#e11d48;">-${formatRupiah(a.keluar)}</td>
            <td style="text-align:right;"><strong>${formatRupiah(a.selisih ?? (a.masuk - a.keluar))}</strong></td>
          </tr>`
        )
        .join('');

      const docTitle = isBankSampah
        ? 'LAPORAN KEUANGAN OPERASIONAL — BANK SAMPAH'
        : 'LAPORAN KEUANGAN OPERASIONAL — POS BURUAN SAE';

      const section3Html = isBankSampah
        ? `
          <h2>3. Rekap Aktivitas Setoran &amp; Bank Sampah Bersinar</h2>
          <table class="data">
            <tbody>
              <tr><td>Setoran Sampah Warga (${laporan.rekap_bank_sampah?.setoran_count || 0} transaksi • ${laporan.rekap_bank_sampah?.setoran_berat || 0} kg)</td><td style="text-align:right;font-weight:bold;color:#047857;">${formatRupiah(laporan.rekap_bank_sampah?.setoran_nominal || 0)}</td></tr>
              <tr><td>Penjualan ke Bank Sampah Bersinar (${laporan.rekap_bank_sampah?.jual_pengepul_count || 0} transaksi • ${laporan.rekap_bank_sampah?.jual_pengepul_berat || 0} kg)</td><td style="text-align:right;font-weight:bold;">${formatRupiah(laporan.rekap_bank_sampah?.jual_pengepul_nominal || 0)}</td></tr>
            </tbody>
          </table>
        `
        : `
          <h2>3. Rekap Pesanan &amp; Posisi Hutang Piutang</h2>
          <table class="data">
            <tbody>
              <tr><td>Total Pesanan (${laporan.rekap_pesanan?.total_pesanan || 0})</td><td style="text-align:right;font-weight:bold;">${formatRupiah(laporan.rekap_pesanan?.total_nilai || 0)}</td></tr>
              <tr><td>Sudah Terbayar (${laporan.rekap_pesanan?.sudah_bayar_count || 0} lunas)</td><td style="text-align:right;color:#047857;">${formatRupiah(laporan.rekap_pesanan?.total_terbayar || 0)}</td></tr>
              <tr><td>Sisa Tagihan (${laporan.rekap_pesanan?.belum_lunas_count || 0} belum lunas)</td><td style="text-align:right;color:#e11d48;">${formatRupiah(laporan.rekap_pesanan?.total_sisa_tagihan || 0)}</td></tr>
              <tr><td>Sisa Hutang ke Pihak Luar</td><td style="text-align:right;color:#e11d48;">${formatRupiah(laporan.rekap_hutang_piutang?.hutang_aktif || 0)}</td></tr>
              <tr><td>Sisa Piutang (Tagihan Masuk)</td><td style="text-align:right;color:#b45309;">${formatRupiah(laporan.rekap_hutang_piutang?.piutang_aktif || 0)}</td></tr>
            </tbody>
          </table>
        `;

      const html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8" />
          <title>${docTitle}</title>
          <style>
            @page { size: A4; margin: 20mm; }
            body { font-family: 'Calibri', 'Arial', sans-serif; color: #151719; font-size: 11pt; line-height: 1.45; }
            .kop { width: 100%; border-bottom: 3px solid #0F4C36; padding-bottom: 8px; margin-bottom: 4px; }
            .kop-sub { border-bottom: 1px solid #0F4C36; margin-bottom: 18px; }
            h2 { font-size: 12pt; color: #0F4C36; margin: 16px 0 6px; }
            table.data { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10pt; }
            table.data th, table.data td { border: 1px solid #cbd5e1; padding: 6px 8px; }
            table.data th { background-color: #f1f5f9; color: #0F4C36; text-align: left; }
          </style>
        </head>
        <body>
          <table class="kop" cellspacing="0" cellpadding="0">
            <tr>
              <td style="width:76px;vertical-align:middle;">
                ${logoSrc ? `<img src="${logoSrc}" width="66" height="66" />` : ''}
              </td>
              <td style="text-align:center;vertical-align:middle;">
                <div style="font-size:10pt;font-weight:bold;color:#436152;letter-spacing:1px;">KELOMPOK SWADAYA MASYARAKAT (KSM)</div>
                <div style="font-size:16pt;font-weight:bold;color:#0F4C36;">BUMI HADE RW 11 — SAKUBUMI</div>
                <div style="font-size:9.5pt;color:#577364;">Buruan SAE • Bank Sampah • Rumah Maggot • Pengelolaan Kas Warga</div>
              </td>
            </tr>
          </table>
          <div class="kop-sub"></div>

          <div style="text-align:center;margin-bottom:18px;">
            <div style="font-size:13pt;font-weight:bold;text-decoration:underline;color:#0F4C36;">${docTitle}</div>
            <div style="font-size:10pt;color:#436152;">Periode: ${formatTanggal(start)} s/d ${formatTanggal(end)}</div>
          </div>

          <h2>1. Arus Kas ${isBankSampah ? 'Bank Sampah' : 'POS Buruan Sae'} per Dompet / Rekening</h2>
          <table class="data">
            <thead>
              <tr>
                <th>Dompet / Rekening</th>
                <th style="text-align:right;">Masuk</th>
                <th style="text-align:right;">Keluar</th>
                <th style="text-align:right;">Bersih</th>
              </tr>
            </thead>
            <tbody>${arusKasRows}</tbody>
          </table>

          <h2>2. Pemasukan &amp; Pengeluaran ${isBankSampah ? 'Bank Sampah' : 'POS Buruan Sae'}</h2>
          <table class="data">
            <thead><tr><th colspan="2">Pemasukan</th></tr></thead>
            <tbody>${pemasukanRows}</tbody>
          </table>
          <table class="data">
            <thead><tr><th colspan="2">Pengeluaran</th></tr></thead>
            <tbody>${pengeluaranRows}</tbody>
          </table>
          <p style="font-weight:bold;font-size:11pt;">Surplus / Defisit: ${formatRupiah(lr?.surplus_defisit || 0)}</p>

          ${section3Html}

          <div style="margin-top:36px;text-align:right;">
            <div>Bandung, ${formatTanggal(today)}</div>
            <div style="font-weight:bold;margin-bottom:48px;">${isBankSampah ? 'Pengurus Bank Sampah Bumi Hade RW 11' : 'Pengurus Utama Bumi Hade RW 11'}</div>
            <div>( __________________________ )</div>
          </div>
        </body>
        </html>
      `;

      const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = isBankSampah
        ? `Laporan-Bank-Sampah-${start}-${end}.doc`
        : `Laporan-POS-Buruan-Hade-${start}-${end}.doc`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Laporan Word (.doc) berhasil diunduh.');
    } catch {
      toast.error('Gagal mengunduh laporan Word.');
    }
  };

  const handleDownloadWordPanen = async () => {
    if (!laporan) return;
    try {
      const logoSrc = await fetchLogoDataUrl();
      const perItemRows = rekapPanenPerItem.length
        ? rekapPanenPerItem
            .map(
              (item, idx) => `
              <tr>
                <td style="text-align:center;">${idx + 1}</td>
                <td><strong>${item.nama_produk}</strong></td>
                <td style="text-align:center;">${item.qty_label}</td>
                <td style="text-align:center;">${item.berat_label}</td>
                <td style="text-align:center;">${item.transaksi_count}x</td>
                <td style="text-align:right;font-weight:bold;color:#0F4C36;">${formatRupiah(item.total_nominal)}</td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="6" style="text-align:center;color:#64748b;">Belum ada data panen pada periode ini.</td></tr>';

      const detailRows = (laporan.rincian_pendapatan_panen?.hari || []).length
        ? laporan.rincian_pendapatan_panen.hari
            .flatMap((h) =>
              h.produk.flatMap((prod, pIdx) => {
                const headerRow = `
                  <tr style="background:#FAF7E8;">
                    ${pIdx === 0 ? `<td rowspan="${h.produk.reduce((s, pr) => s + 1 + pr.items.length, 0)}" style="vertical-align:top;font-weight:bold;">${formatTanggal(h.tanggal)}</td>` : ''}
                    <td colspan="2" style="font-weight:bold;color:#0F4C36;">${prod.nama_produk}</td>
                    <td style="text-align:right;font-weight:bold;color:#0F4C36;">${formatRupiah(prod.total_produk)}</td>
                  </tr>`;
                const buyerRows = prod.items
                  .map(
                    (it) => `
                    <tr>
                      <td style="padding-left:20px;">${it.nama_pembeli}${it.status_bayar !== 'SUDAH_BAYAR' ? ' <span style="color:#e11d48;">(Belum Lunas)</span>' : ''}</td>
                      <td style="text-align:center;">${it.qty} ${it.satuan}${it.berat_kg !== null && it.berat_kg !== undefined ? ` (${it.berat_kg} kg)` : ''}</td>
                      <td style="text-align:right;">${formatRupiah(it.subtotal)}</td>
                    </tr>`
                  )
                  .join('');
                return [headerRow, buyerRows];
              })
            )
            .join('')
        : '<tr><td colspan="4" style="text-align:center;color:#64748b;">Belum ada catatan penjualan/panen pada periode ini.</td></tr>';

      const isPerItemOnly = activeSheet === 'panen_item';
      const totalPendapatan = laporan.rincian_pendapatan_panen?.total_pendapatan || 0;
      const totalPiutang = laporan.rincian_pendapatan_panen?.total_piutang ?? laporan.rekap_pesanan?.total_sisa_tagihan ?? 0;
      const totalSaldo = laporan.rincian_pendapatan_panen?.total_saldo_saat_ini ?? Math.max(0, totalPendapatan - totalPiutang);

      const summaryRowsHtml = `
        <tr style="background:#f1f5f9;font-weight:bold;color:#0F4C36;">
          <td colspan="${isPerItemOnly ? 5 : 3}" style="text-align:right;">TOTAL PENDAPATAN PANEN</td>
          <td style="text-align:right;">${formatRupiah(totalPendapatan)}</td>
        </tr>
        <tr style="background:#fff1f2;font-weight:bold;color:#be123c;">
          <td colspan="${isPerItemOnly ? 5 : 3}" style="text-align:right;">PIUTANG SAAT INI (BELUM LUNAS)</td>
          <td style="text-align:right;">${formatRupiah(totalPiutang)}</td>
        </tr>
        <tr style="background:#ecfdf5;font-weight:bold;color:#065f46;">
          <td colspan="${isPerItemOnly ? 5 : 3}" style="text-align:right;">SALDO SAAT INI (SUDAH TERBAYAR)</td>
          <td style="text-align:right;">${formatRupiah(totalSaldo)}</td>
        </tr>
      `;

      const docHeading = isPerItemOnly
        ? 'LAPORAN REKAPITULASI PENDAPATAN PANEN PER ITEM'
        : 'LAPORAN RINCIAN PENDAPATAN PANEN & PENJUALAN';

      const tableContentHtml = isPerItemOnly
        ? `
          <table class="data">
            <thead>
              <tr>
                <th style="width:36px;text-align:center;">No</th>
                <th>Nama Item / Produk</th>
                <th style="text-align:center;">Total Qty</th>
                <th style="text-align:center;">Total Berat</th>
                <th style="text-align:center;">Transaksi</th>
                <th style="text-align:right;">Total Nominal</th>
              </tr>
            </thead>
            <tbody>
              ${perItemRows}
              ${summaryRowsHtml}
            </tbody>
          </table>
        `
        : `
          <table class="data">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Produk Panen &amp; Pembeli</th>
                <th style="text-align:center;">Qty</th>
                <th style="text-align:right;">Nominal</th>
              </tr>
            </thead>
            <tbody>
              ${detailRows}
              ${summaryRowsHtml}
            </tbody>
          </table>
        `;

      const html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8" />
          <title>${docHeading}</title>
          <style>
            @page { size: A4; margin: 18mm; }
            body { font-family: 'Calibri', 'Arial', sans-serif; color: #151719; font-size: 10.5pt; line-height: 1.4; }
            .kop { width: 100%; border-bottom: 3px solid #0F4C36; padding-bottom: 8px; margin-bottom: 4px; }
            .kop-sub { border-bottom: 1px solid #0F4C36; margin-bottom: 16px; }
            h2 { font-size: 11.5pt; color: #0F4C36; margin: 14px 0 6px; }
            table.data { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 9.5pt; }
            table.data th, table.data td { border: 1px solid #cbd5e1; padding: 5px 8px; }
            table.data th { background-color: #f1f5f9; color: #0F4C36; text-align: left; }
          </style>
        </head>
        <body>
          <table class="kop" cellspacing="0" cellpadding="0">
            <tr>
              <td style="width:76px;vertical-align:middle;">
                ${logoSrc ? `<img src="${logoSrc}" width="66" height="66" />` : ''}
              </td>
              <td style="text-align:center;vertical-align:middle;">
                <div style="font-size:10pt;font-weight:bold;color:#436152;letter-spacing:1px;">KELOMPOK SWADAYA MASYARAKAT (KSM)</div>
                <div style="font-size:16pt;font-weight:bold;color:#0F4C36;">BUMI HADE RW 11 — SAKUBUMI</div>
                <div style="font-size:9.5pt;color:#577364;">Buruan SAE • Bank Sampah • Rumah Maggot • Pengelolaan Kas Warga</div>
              </td>
            </tr>
          </table>
          <div class="kop-sub"></div>

          <div style="text-align:center;margin-bottom:16px;">
            <div style="font-size:13pt;font-weight:bold;text-decoration:underline;color:#0F4C36;">${docHeading}</div>
            <div style="font-size:10pt;color:#436152;">Periode: ${formatTanggal(start)} s/d ${formatTanggal(end)}</div>
          </div>

          ${tableContentHtml}

          <div style="margin-top:32px;text-align:right;">
            <div>Bandung, ${formatTanggal(today)}</div>
            <div style="font-weight:bold;margin-bottom:44px;">Pengurus Utama Bumi Hade RW 11</div>
            <div>( __________________________ )</div>
          </div>
        </body>
        </html>
      `;

      const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = isPerItemOnly
        ? `Rekap-Pendapatan-Panen-Per-Item-HVS-${start}-${end}.doc`
        : `Rincian-Pendapatan-Panen-Harian-HVS-${start}-${end}.doc`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Laporan HVS Pendapatan Panen (.doc) berhasil diunduh.');
    } catch {
      toast.error('Gagal mengunduh laporan Word Panen.');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Page Title & Desktop Download Button */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-3xl font-extrabold text-[#0F4C36] tracking-tight">
            Laporan Keuangan Bumi Hade
          </h1>
          <p className="text-xs sm:text-sm text-[#436152]">
            Pratinjau dokumen resmi HVS A4 siap cetak &amp; unduh ({activeSheet === 'panen' || activeSheet === 'panen_item' ? 'HVS / Word / Excel' : 'HVS / Word'}).
          </p>
        </div>
        <div className="hidden sm:flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            disabled={loading || !laporan}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#D6DFC8] hover:bg-[#FAF7E8] disabled:opacity-50 text-[#0F4C36] text-xs font-extrabold shadow-xs transition-colors"
          >
            <Printer className="w-4 h-4 text-[#0F4C36]" />
            <span>Cetak HVS</span>
          </button>
          {activeSheet === 'panen' || activeSheet === 'panen_item' ? (
            <>
              <button
                type="button"
                onClick={handleDownloadWordPanen}
                disabled={loading || !laporan}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Word HVS</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadExcel}
                disabled={loading || !laporan || downloadingExcel}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#A3D929]" />
                <span>{downloadingExcel ? 'Menyiapkan Excel...' : 'Unduh Excel (.xlsx)'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleDownloadWord}
              disabled={loading || !laporan}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              Unduh Word (.doc)
            </button>
          )}
        </div>
      </div>

      {/* Toolbar: Filter Periode + Mobile Download + Segmented HVS Switcher */}
      <div className="no-print space-y-3 pb-3 border-b border-[#D6DFC8]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <FilterDropdown
              label="Periode"
              activeCount={1}
            >
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1">
                    Dari Tanggal
                  </label>
                  <KalenderInput value={start} onChange={setStart} />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1">
                    Sampai Tanggal
                  </label>
                  <KalenderInput value={end} onChange={setEnd} />
                </div>
              </div>
            </FilterDropdown>
            <span className="hidden sm:inline text-xs font-semibold text-[#436152]">
              <strong className="text-[#0F4C36]">{formatTanggal(start)}</strong> s/d{' '}
              <strong className="text-[#0F4C36]">{formatTanggal(end)}</strong>
            </span>
          </div>

          {/* Mobile Download Button (sebaris dengan Filter) */}
          <div className="sm:hidden flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => window.print()}
              disabled={loading || !laporan}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white border border-[#D6DFC8] disabled:opacity-50 text-[#0F4C36] text-xs font-extrabold shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>HVS</span>
            </button>
            {activeSheet === 'panen' || activeSheet === 'panen_item' ? (
              <button
                type="button"
                onClick={handleDownloadExcel}
                disabled={loading || !laporan || downloadingExcel}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#A3D929]" />
                <span>{downloadingExcel ? 'Proses...' : 'Excel'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDownloadWord}
                disabled={loading || !laporan}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Word</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Period Info */}
        <p className="sm:hidden text-[11px] font-semibold text-[#577364]">
          Periode: <strong className="text-[#0F4C36]">{formatTanggal(start)}</strong> s/d{' '}
          <strong className="text-[#0F4C36]">{formatTanggal(end)}</strong>
        </p>

        {/* Segmented 4-Tab HVS Switcher */}
        <div className="grid grid-cols-2 sm:inline-flex p-1 rounded-none bg-white border border-[#D6DFC8] shadow-2xs gap-1">
          {[
            { id: 'pos', label: 'POS Buruan Sae', shortLabel: 'POS Sae', icon: FileText },
            { id: 'bank_sampah', label: 'Bank Sampah', shortLabel: 'Bank Sampah', icon: Recycle },
            { id: 'panen_item', label: 'Rekap Panen Per Item', shortLabel: 'Panen Per Item', icon: ListOrdered },
            { id: 'panen', label: 'Rincian Panen Harian', shortLabel: 'Panen Harian', icon: Sprout },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeSheet === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSheet(item.id)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-4 py-2 rounded-none text-[11px] sm:text-xs font-extrabold transition-all text-center ${
                  active
                    ? 'bg-[#0F4C36] text-white shadow-xs'
                    : 'text-[#436152] hover:text-[#0F4C36] hover:bg-[#FAF7E8]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#A3D929]' : ''}`} />
                <span className="sm:hidden leading-tight">{item.shortLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="max-w-[794px] mx-auto bg-white border border-[#D6DFC8] p-12 text-center text-sm text-[#577364] shadow-sm">
          Menyusun dokumen laporan A4...
        </div>
      ) : errorMsg || !laporan ? (
        <div className="max-w-[794px] mx-auto bg-white border border-[#D6DFC8] p-10 text-center space-y-3 shadow-sm">
          <p className="text-sm font-bold text-rose-600">
            {errorMsg || 'Data laporan belum tersedia untuk periode ini.'}
          </p>
          <button
            type="button"
            onClick={loadLaporan}
            className="px-5 py-2 rounded-full bg-[#0F4C36] hover:bg-[#146346] text-white text-xs font-extrabold"
          >
            Muat Ulang Laporan
          </button>
        </div>
      ) : (
        <>
        {/* Kertas HVS A4 #1: POS Buruan Sae */}
        {activeSheet === 'pos' && (
        <div className="hvs-sheet max-w-[794px] mx-auto bg-white border border-[#D6DFC8] shadow-[0_14px_42px_-10px_rgba(15,76,54,0.16)] px-3.5 sm:px-12 py-5 sm:py-12 space-y-4 sm:space-y-6 text-[#151719]">
          {/* Kop Laporan Resmi */}
          <div>
            <div className="flex items-center gap-2.5 sm:gap-4 pb-2.5 sm:pb-3 border-b-[2px] sm:border-b-[3px] border-[#0F4C36]">
              <img
                src="/bh%201.png"
                alt="Logo Bumi Hade"
                className="w-11 h-11 sm:w-20 sm:h-20 object-contain shrink-0"
              />
              <div className="flex-1 text-center min-w-0">
                <p className="text-[8px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-[#436152]">
                  Kelompok Swadaya Masyarakat (KSM)
                </p>
                <h2 className="font-display text-sm sm:text-2xl font-extrabold text-[#0F4C36] tracking-tight leading-tight">
                  BUMI HADE RW 11 — SAKUBUMI
                </h2>
                <p className="text-[8px] sm:text-xs text-[#577364] mt-0.5 leading-snug">
                  Buruan SAE • Bank Sampah • Rumah Maggot • Pengelolaan Kas Warga
                </p>
              </div>
            </div>
            <div className="border-b border-[#0F4C36] mt-0.5" />
          </div>

          {/* Judul Dokumen */}
          <div className="text-center space-y-0.5 sm:space-y-1">
            <h3 className="font-display text-xs sm:text-base font-extrabold uppercase underline underline-offset-4 text-[#0F4C36]">
              Laporan Keuangan Operasional — POS Buruan Sae
            </h3>
            <p className="text-[10px] sm:text-xs text-[#436152]">
              Periode: {formatTanggal(start)} s/d {formatTanggal(end)}
            </p>
          </div>

          {/* 1. Arus Kas POS Buruan Sae per Dompet */}
          <div className="space-y-1.5 sm:space-y-2.5">
            <h4 className="font-display text-[11px] sm:text-sm font-extrabold text-[#0F4C36]">
              1. Arus Kas POS Buruan Sae per Dompet / Rekening
            </h4>
            <MobileScrollHint className="rounded-lg border border-pink-100" />
            <div className="overflow-x-auto">
              <table className="w-full text-[9px] sm:text-sm text-left border border-slate-300 border-collapse">
                <thead className="bg-slate-100 text-[8px] sm:text-[11px] font-bold uppercase text-[#0F4C36]">
                  <tr>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2">Dompet / Rekening</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Masuk POS</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Keluar POS</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Bersih POS</th>
                  </tr>
                </thead>
                <tbody>
                  {(laporan.arus_kas_pos || []).map((a) => (
                    <tr key={a.id}>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 font-semibold text-slate-900 leading-tight">
                        {a.nama_akun}{' '}
                        <span className="hidden sm:inline text-[11px] font-normal text-slate-500">({a.jenis})</span>
                      </td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right text-emerald-700 font-semibold whitespace-nowrap">+{formatRupiah(a.masuk)}</td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right text-rose-600 font-semibold whitespace-nowrap">-{formatRupiah(a.keluar)}</td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right font-extrabold text-[#0F4C36] whitespace-nowrap">{formatRupiah(a.selisih ?? (a.masuk - a.keluar))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Laba Rugi POS Buruan Sae */}
          <div className="space-y-1.5 sm:space-y-2.5">
            <h4 className="font-display text-[11px] sm:text-sm font-extrabold text-[#0F4C36]">
              2. Laporan Laba Rugi Operasional (POS Buruan Sae)
            </h4>
            <div className="border border-slate-300 p-3 sm:p-4 space-y-1.5 sm:space-y-2 text-[10px] sm:text-sm">
              <p className="text-[9px] sm:text-[11px] font-bold uppercase text-emerald-700">Pemasukan</p>
              {(laporan.laba_rugi_pos?.rincian_pemasukan || []).length === 0 ? (
                <p className="text-[10px] sm:text-xs text-slate-400">Tidak ada pemasukan POS Buruan Sae.</p>
              ) : (
                laporan.laba_rugi_pos.rincian_pemasukan.map((p) => (
                  <div key={p.kategori} className="flex justify-between gap-2">
                    <span>{p.kategori}</span>
                    <span className="font-bold text-emerald-700 whitespace-nowrap">{formatRupiah(p.total)}</span>
                  </div>
                ))
              )}

              <p className="text-[9px] sm:text-[11px] font-bold uppercase text-rose-700 pt-1.5 sm:pt-2">Pengeluaran</p>
              {(laporan.laba_rugi_pos?.rincian_pengeluaran || []).length === 0 ? (
                <p className="text-[10px] sm:text-xs text-slate-400">Tidak ada pengeluaran POS Buruan Sae.</p>
              ) : (
                laporan.laba_rugi_pos.rincian_pengeluaran.map((k) => (
                  <div key={k.kategori} className="flex justify-between gap-2">
                    <span>{k.kategori}</span>
                    <span className="font-bold text-rose-600 whitespace-nowrap">{formatRupiah(k.total)}</span>
                  </div>
                ))
              )}

              <div className="pt-2 border-t border-slate-300 flex justify-between items-center">
                <span className="font-extrabold text-[#0F4C36]">Surplus / Defisit POS Buruan Sae</span>
                <span className={`font-extrabold text-xs sm:text-base ${(laporan.laba_rugi_pos?.surplus_defisit || 0) >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {formatRupiah(laporan.laba_rugi_pos?.surplus_defisit || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Rekap Pesanan & Hutang Piutang */}
          <div className="space-y-1.5 sm:space-y-2.5">
            <h4 className="font-display text-[11px] sm:text-sm font-extrabold text-[#0F4C36]">
              3. Rekap Pesanan &amp; Posisi Hutang Piutang
            </h4>
            <table className="w-full text-[10px] sm:text-sm border border-slate-300 border-collapse">
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2">Total Pesanan ({laporan.rekap_pesanan.total_pesanan})</td>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-right font-bold whitespace-nowrap">{formatRupiah(laporan.rekap_pesanan.total_nilai)}</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-emerald-700">Sudah Terbayar ({laporan.rekap_pesanan.sudah_bayar_count} lunas)</td>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-right font-bold text-emerald-700 whitespace-nowrap">{formatRupiah(laporan.rekap_pesanan.total_terbayar)}</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-rose-600">Sisa Tagihan ({laporan.rekap_pesanan.belum_lunas_count} belum lunas)</td>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-right font-bold text-rose-600 whitespace-nowrap">{formatRupiah(laporan.rekap_pesanan.total_sisa_tagihan)}</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-rose-600">Sisa Hutang ke Pihak Luar</td>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-right font-bold text-rose-600 whitespace-nowrap">{formatRupiah(laporan.rekap_hutang_piutang.hutang_aktif)}</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-amber-700">Sisa Piutang (Tagihan Masuk)</td>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-right font-bold text-amber-700 whitespace-nowrap">{formatRupiah(laporan.rekap_hutang_piutang.piutang_aktif)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Tanda Tangan Resmi */}
          <div className="pt-4 sm:pt-8 flex justify-end">
            <div className="text-center text-[10px] sm:text-sm space-y-0.5 sm:space-y-1">
              <p>Bandung, {formatTanggal(today)}</p>
              <p className="font-bold text-[#0F4C36]">Pengurus Utama Bumi Hade RW 11</p>
              <div className="h-10 sm:h-14" />
              <p className="font-semibold">( __________________________ )</p>
            </div>
          </div>
        </div>
        )}

        {/* Kertas HVS A4 #2: Laporan Keuangan Operasional — Bank Sampah */}
        {activeSheet === 'bank_sampah' && (
        <div className="hvs-sheet max-w-[794px] mx-auto bg-white border border-[#D6DFC8] shadow-[0_14px_42px_-10px_rgba(15,76,54,0.16)] px-3.5 sm:px-12 py-5 sm:py-12 space-y-4 sm:space-y-6 text-[#151719]">
          {/* Kop Laporan Resmi */}
          <div>
            <div className="flex items-center gap-2.5 sm:gap-4 pb-2.5 sm:pb-3 border-b-[2px] sm:border-b-[3px] border-[#0F4C36]">
              <img
                src="/bh%201.png"
                alt="Logo Bumi Hade"
                className="w-11 h-11 sm:w-20 sm:h-20 object-contain shrink-0"
              />
              <div className="flex-1 text-center min-w-0">
                <p className="text-[8px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-[#436152]">
                  Kelompok Swadaya Masyarakat (KSM)
                </p>
                <h2 className="font-display text-sm sm:text-2xl font-extrabold text-[#0F4C36] tracking-tight leading-tight">
                  BUMI HADE RW 11 — SAKUBUMI
                </h2>
                <p className="text-[8px] sm:text-xs text-[#577364] mt-0.5 leading-snug">
                  Buruan SAE • Bank Sampah • Rumah Maggot • Pengelolaan Kas Warga
                </p>
              </div>
            </div>
            <div className="border-b border-[#0F4C36] mt-0.5" />
          </div>

          {/* Judul Dokumen Bank Sampah */}
          <div className="text-center space-y-0.5 sm:space-y-1">
            <h3 className="font-display text-xs sm:text-base font-extrabold uppercase underline underline-offset-4 text-[#0F4C36]">
              Laporan Keuangan Operasional — Bank Sampah
            </h3>
            <p className="text-[10px] sm:text-xs text-[#436152]">
              Periode: {formatTanggal(start)} s/d {formatTanggal(end)}
            </p>
          </div>

          {/* 1. Arus Kas Bank Sampah per Dompet */}
          <div className="space-y-1.5 sm:space-y-2.5">
            <h4 className="font-display text-[11px] sm:text-sm font-extrabold text-[#0F4C36]">
              1. Arus Kas Bank Sampah per Dompet / Rekening
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-[9px] sm:text-sm text-left border border-slate-300 border-collapse">
                <thead className="bg-slate-100 text-[8px] sm:text-[11px] font-bold uppercase text-[#0F4C36]">
                  <tr>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2">Dompet / Rekening</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Masuk BS</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Keluar BS</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Bersih BS</th>
                  </tr>
                </thead>
                <tbody>
                  {(laporan.arus_kas_bank_sampah || []).map((a) => (
                    <tr key={a.id}>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 font-semibold text-slate-900 leading-tight">
                        {a.nama_akun}{' '}
                        <span className="hidden sm:inline text-[11px] font-normal text-slate-500">({a.jenis})</span>
                      </td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right text-emerald-700 font-semibold whitespace-nowrap">+{formatRupiah(a.masuk)}</td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right text-rose-600 font-semibold whitespace-nowrap">-{formatRupiah(a.keluar)}</td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right font-extrabold text-[#0F4C36] whitespace-nowrap">{formatRupiah(a.selisih ?? (a.masuk - a.keluar))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Laba Rugi Bank Sampah */}
          <div className="space-y-1.5 sm:space-y-2.5">
            <h4 className="font-display text-[11px] sm:text-sm font-extrabold text-[#0F4C36]">
              2. Laporan Pemasukan &amp; Pengeluaran Bank Sampah
            </h4>
            <div className="border border-slate-300 p-3 sm:p-4 space-y-1.5 sm:space-y-2 text-[10px] sm:text-sm">
              <p className="text-[9px] sm:text-[11px] font-bold uppercase text-emerald-700">Pemasukan Bank Sampah</p>
              {(laporan.laba_rugi_bank_sampah?.rincian_pemasukan || []).length === 0 ? (
                <p className="text-[10px] sm:text-xs text-slate-400">Tidak ada pemasukan Bank Sampah.</p>
              ) : (
                laporan.laba_rugi_bank_sampah.rincian_pemasukan.map((p) => (
                  <div key={p.kategori} className="flex justify-between gap-2">
                    <span>{p.kategori}</span>
                    <span className="font-bold text-emerald-700 whitespace-nowrap">{formatRupiah(p.total)}</span>
                  </div>
                ))
              )}

              <p className="text-[9px] sm:text-[11px] font-bold uppercase text-rose-700 pt-1.5 sm:pt-2">Pengeluaran Bank Sampah</p>
              {(laporan.laba_rugi_bank_sampah?.rincian_pengeluaran || []).length === 0 ? (
                <p className="text-[10px] sm:text-xs text-slate-400">Tidak ada pengeluaran Bank Sampah.</p>
              ) : (
                laporan.laba_rugi_bank_sampah.rincian_pengeluaran.map((k) => (
                  <div key={k.kategori} className="flex justify-between gap-2">
                    <span>{k.kategori}</span>
                    <span className="font-bold text-rose-600 whitespace-nowrap">{formatRupiah(k.total)}</span>
                  </div>
                ))
              )}

              <div className="pt-2 border-t border-slate-300 flex justify-between items-center">
                <span className="font-extrabold text-[#0F4C36]">Surplus / Defisit Bank Sampah</span>
                <span className={`font-extrabold text-xs sm:text-base ${(laporan.laba_rugi_bank_sampah?.surplus_defisit || 0) >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {formatRupiah(laporan.laba_rugi_bank_sampah?.surplus_defisit || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Rekap Aktivitas Bank Sampah */}
          <div className="space-y-1.5 sm:space-y-2.5">
            <h4 className="font-display text-[11px] sm:text-sm font-extrabold text-[#0F4C36]">
              3. Rekap Aktivitas Setoran &amp; Bank Sampah Bersinar
            </h4>
            <table className="w-full text-[10px] sm:text-sm border border-slate-300 border-collapse">
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2">
                    Setoran Sampah Warga ({laporan.rekap_bank_sampah?.setoran_count || 0} transaksi • {laporan.rekap_bank_sampah?.setoran_berat || 0} kg)
                  </td>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-right font-bold text-emerald-700 whitespace-nowrap">
                    {formatRupiah(laporan.rekap_bank_sampah?.setoran_nominal || 0)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2">
                    Penjualan ke Bank Sampah Bersinar ({laporan.rekap_bank_sampah?.jual_pengepul_count || 0} transaksi • {laporan.rekap_bank_sampah?.jual_pengepul_berat || 0} kg)
                  </td>
                  <td className="border border-slate-300 px-2.5 sm:px-3 py-1.5 sm:py-2 text-right font-bold text-[#0F4C36] whitespace-nowrap">
                    {formatRupiah(laporan.rekap_bank_sampah?.jual_pengepul_nominal || 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Tanda Tangan Resmi Kertas Bank Sampah */}
          <div className="pt-4 sm:pt-8 flex justify-end">
            <div className="text-center text-[10px] sm:text-sm space-y-0.5 sm:space-y-1">
              <p>Bandung, {formatTanggal(today)}</p>
              <p className="font-bold text-[#0F4C36]">Pengurus Bank Sampah Bumi Hade RW 11</p>
              <div className="h-10 sm:h-14" />
              <p className="font-semibold">( __________________________ )</p>
            </div>
          </div>
        </div>
        )}

        {/* Kertas HVS A4 #3: Rekapitulasi Pendapatan Panen Per Item */}
        {activeSheet === 'panen_item' && (
        <div className="hvs-sheet max-w-[794px] mx-auto bg-white border border-[#D6DFC8] shadow-[0_14px_42px_-10px_rgba(15,76,54,0.16)] px-3.5 sm:px-12 py-5 sm:py-12 space-y-4 sm:space-y-6 text-[#151719]">
          {/* Kop Laporan Resmi */}
          <div>
            <div className="flex items-center gap-2.5 sm:gap-4 pb-2.5 sm:pb-3 border-b-[2px] sm:border-b-[3px] border-[#0F4C36]">
              <img
                src="/bh%201.png"
                alt="Logo Bumi Hade"
                className="w-11 h-11 sm:w-20 sm:h-20 object-contain shrink-0"
              />
              <div className="flex-1 text-center min-w-0">
                <p className="text-[8px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-[#436152]">
                  Kelompok Swadaya Masyarakat (KSM)
                </p>
                <h2 className="font-display text-sm sm:text-2xl font-extrabold text-[#0F4C36] tracking-tight leading-tight">
                  BUMI HADE RW 11 — SAKUBUMI
                </h2>
                <p className="text-[8px] sm:text-xs text-[#577364] mt-0.5 leading-snug">
                  Buruan SAE • Bank Sampah • Rumah Maggot • Pengelolaan Kas Warga
                </p>
              </div>
            </div>
            <div className="border-b border-[#0F4C36] mt-0.5" />
          </div>

          {/* Judul Dokumen Kertas #3 */}
          <div className="text-center space-y-0.5 sm:space-y-1">
            <h3 className="font-display text-xs sm:text-base font-extrabold uppercase underline underline-offset-4 text-[#0F4C36]">
              Laporan Rekapitulasi Pendapatan Panen Per Item
            </h3>
            <p className="text-[10px] sm:text-xs text-[#436152]">
              Periode: {formatTanggal(start)} s/d {formatTanggal(end)}
            </p>
          </div>

          {rekapPanenPerItem.length === 0 ? (
            <div className="border border-dashed border-slate-300 p-8 text-center text-xs sm:text-sm text-[#577364]">
              Belum ada catatan penjualan/panen pada periode ini.
            </div>
          ) : (
            <div className="space-y-4">
              <MobileScrollHint />
              <div className="overflow-x-auto">
                <table className="w-full text-[10px] sm:text-xs border border-slate-300 border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-[#0F4C36]">
                      <th className="border border-slate-300 px-2 py-2 text-center w-9">No</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">Nama Item / Produk</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center whitespace-nowrap">Total Qty</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center whitespace-nowrap">Total Berat</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center whitespace-nowrap">Transaksi</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-right whitespace-nowrap">Total Nominal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rekapPanenPerItem.map((item, idx) => (
                      <tr key={item.nama_produk}>
                        <td className="border border-slate-300 px-2 py-2 text-center text-[#436152]">{idx + 1}</td>
                        <td className="border border-slate-300 px-2.5 py-2 font-bold text-[#0F4C36]">{item.nama_produk}</td>
                        <td className="border border-slate-300 px-2.5 py-2 text-center text-[#436152] whitespace-nowrap">{item.qty_label}</td>
                        <td className="border border-slate-300 px-2.5 py-2 text-center font-semibold text-[#0F4C36] whitespace-nowrap">{item.berat_label}</td>
                        <td className="border border-slate-300 px-2.5 py-2 text-center text-[#436152]">{item.transaksi_count}x</td>
                        <td className="border border-slate-300 px-2.5 py-2 text-right font-extrabold text-[#0F4C36] whitespace-nowrap">
                          {formatRupiah(item.total_nominal)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-extrabold text-[#0F4C36]">
                      <td colSpan={5} className="border border-slate-300 px-3 py-2 text-right uppercase">
                        Total Pendapatan Panen
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right whitespace-nowrap text-xs sm:text-sm">
                        {formatRupiah(laporan.rincian_pendapatan_panen?.total_pendapatan || 0)}
                      </td>
                    </tr>
                    <tr className="bg-rose-50/70 font-bold text-rose-700">
                      <td colSpan={5} className="border border-slate-300 px-3 py-2 text-right uppercase">
                        Piutang Saat Ini (Belum Lunas)
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right whitespace-nowrap text-xs sm:text-sm">
                        {formatRupiah(laporan.rincian_pendapatan_panen?.total_piutang ?? laporan.rekap_pesanan?.total_sisa_tagihan ?? 0)}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50 font-extrabold text-emerald-800">
                      <td colSpan={5} className="border border-slate-300 px-3 py-2 text-right uppercase">
                        Saldo Saat Ini (Sudah Terbayar)
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right whitespace-nowrap text-xs sm:text-sm">
                        {formatRupiah(
                          laporan.rincian_pendapatan_panen?.total_saldo_saat_ini ??
                            Math.max(
                              0,
                              (laporan.rincian_pendapatan_panen?.total_pendapatan || 0) -
                                (laporan.rekap_pesanan?.total_sisa_tagihan || 0)
                            )
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tanda Tangan Resmi Kertas #3 */}
          <div className="pt-4 sm:pt-8 flex justify-end">
            <div className="text-center text-[10px] sm:text-sm space-y-0.5 sm:space-y-1">
              <p>Bandung, {formatTanggal(today)}</p>
              <p className="font-bold text-[#0F4C36]">Pengurus Utama Bumi Hade RW 11</p>
              <div className="h-10 sm:h-14" />
              <p className="font-semibold">( __________________________ )</p>
            </div>
          </div>
        </div>
        )}

        {/* Kertas HVS A4 #4: Rincian Transaksi Per Tanggal, Item & Pembeli */}
        {activeSheet === 'panen' && (
        <div className="hvs-sheet max-w-[794px] mx-auto bg-white border border-[#D6DFC8] shadow-[0_14px_42px_-10px_rgba(15,76,54,0.16)] px-3.5 sm:px-12 py-5 sm:py-12 space-y-4 sm:space-y-6 text-[#151719]">
          {/* Kop Laporan Resmi */}
          <div>
            <div className="flex items-center gap-2.5 sm:gap-4 pb-2.5 sm:pb-3 border-b-[2px] sm:border-b-[3px] border-[#0F4C36]">
              <img
                src="/bh%201.png"
                alt="Logo Bumi Hade"
                className="w-11 h-11 sm:w-20 sm:h-20 object-contain shrink-0"
              />
              <div className="flex-1 text-center min-w-0">
                <p className="text-[8px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-[#436152]">
                  Kelompok Swadaya Masyarakat (KSM)
                </p>
                <h2 className="font-display text-sm sm:text-2xl font-extrabold text-[#0F4C36] tracking-tight leading-tight">
                  BUMI HADE RW 11 — SAKUBUMI
                </h2>
                <p className="text-[8px] sm:text-xs text-[#577364] mt-0.5 leading-snug">
                  Buruan SAE • Bank Sampah • Rumah Maggot • Pengelolaan Kas Warga
                </p>
              </div>
            </div>
            <div className="border-b border-[#0F4C36] mt-0.5" />
          </div>

          {/* Judul Dokumen Kertas #4 */}
          <div className="text-center space-y-0.5 sm:space-y-1">
            <h3 className="font-display text-xs sm:text-base font-extrabold uppercase underline underline-offset-4 text-[#0F4C36]">
              Laporan Rincian Transaksi Panen Per Tanggal, Item &amp; Pembeli
            </h3>
            <p className="text-[10px] sm:text-xs text-[#436152]">
              Periode: {formatTanggal(start)} s/d {formatTanggal(end)}
            </p>
          </div>

          {/* Tabel Buku Catatan Pendapatan Panen */}
          {(laporan.rincian_pendapatan_panen?.hari || []).length === 0 ? (
            <div className="border border-dashed border-slate-300 p-8 text-center text-xs sm:text-sm text-[#577364]">
              Belum ada catatan penjualan/panen pada periode ini.
            </div>
          ) : (
            <div className="space-y-4">
              <MobileScrollHint />
              <div className="overflow-x-auto">
                <table className="w-full text-[10px] sm:text-xs border border-slate-300 border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-[#0F4C36]">
                      <th className="border border-slate-300 px-2.5 py-2 text-left whitespace-nowrap">Tanggal</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">Produk Panen &amp; Pembeli</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center whitespace-nowrap">Qty</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-right whitespace-nowrap">Nominal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {laporan.rincian_pendapatan_panen.hari.map((h) => {
                      const totalRowsHari = h.produk.reduce((sum, pr) => sum + 1 + pr.items.length, 0);
                      let renderedDateCell = false;

                      return h.produk.flatMap((prod) => {
                        const rows = [];
                        // Baris Nama Produk (seperti "Panen Lele", "Panen Terong", "Jual Rimpang")
                        rows.push(
                          <tr key={`${h.tanggal}-${prod.nama_produk}-hdr`} className="bg-[#FAF7E8]/70">
                            {!renderedDateCell && (
                              <td
                                rowSpan={totalRowsHari}
                                className="border border-slate-300 px-2.5 py-2 font-bold text-[#0F4C36] align-top whitespace-nowrap bg-white"
                              >
                                {formatTanggal(h.tanggal)}
                              </td>
                            )}
                            <td
                              colSpan={2}
                              className="border border-slate-300 px-2.5 py-1.5 font-extrabold text-[#0F4C36]"
                            >
                              {prod.nama_produk}
                            </td>
                            <td className="border border-slate-300 px-2.5 py-1.5 text-right font-extrabold text-[#0F4C36] whitespace-nowrap">
                              {formatRupiah(prod.total_produk)}
                            </td>
                          </tr>
                        );
                        renderedDateCell = true;

                        // Baris Pembeli per Produk (seperti "Asri 1 kg — Rp 27.500")
                        prod.items.forEach((it, idx) => {
                          rows.push(
                            <tr key={`${h.tanggal}-${prod.nama_produk}-${idx}`}>
                              <td className="border border-slate-300 pl-6 pr-2.5 py-1.5 text-[#436152]">
                                {it.nama_pembeli}
                                {it.status_bayar !== 'SUDAH_BAYAR' && (
                                  <span className="ml-1.5 text-[9px] font-bold text-rose-600">(Belum Lunas)</span>
                                )}
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5 text-center whitespace-nowrap text-[#436152]">
                                <span>{it.qty} {it.satuan}</span>
                                {it.berat_kg !== null &&
                                  it.berat_kg !== undefined &&
                                  String(it.satuan || '').trim().toLowerCase() !== 'kg' && (
                                    <span className="block text-[10px] font-bold text-[#0F4C36]">
                                      ({it.berat_kg} kg)
                                    </span>
                                  )}
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold whitespace-nowrap text-[#151719]">
                                {formatRupiah(it.subtotal)}
                              </td>
                            </tr>
                          );
                        });

                        return rows;
                      });
                    })}
                    <tr className="bg-slate-100 font-extrabold text-[#0F4C36]">
                      <td colSpan={3} className="border border-slate-300 px-3 py-2 text-right uppercase">
                        Total Pendapatan Panen
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right text-[#0F4C36] whitespace-nowrap text-xs sm:text-sm">
                        {formatRupiah(laporan.rincian_pendapatan_panen?.total_pendapatan || 0)}
                      </td>
                    </tr>
                    <tr className="bg-rose-50/70 font-bold text-rose-700">
                      <td colSpan={3} className="border border-slate-300 px-3 py-2 text-right uppercase">
                        Piutang Saat Ini (Belum Lunas)
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right whitespace-nowrap text-xs sm:text-sm">
                        {formatRupiah(laporan.rincian_pendapatan_panen?.total_piutang ?? laporan.rekap_pesanan?.total_sisa_tagihan ?? 0)}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50 font-extrabold text-emerald-800">
                      <td colSpan={3} className="border border-slate-300 px-3 py-2 text-right uppercase">
                        Saldo Saat Ini (Sudah Terbayar)
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right whitespace-nowrap text-xs sm:text-sm">
                        {formatRupiah(
                          laporan.rincian_pendapatan_panen?.total_saldo_saat_ini ??
                            Math.max(
                              0,
                              (laporan.rincian_pendapatan_panen?.total_pendapatan || 0) -
                                (laporan.rekap_pesanan?.total_sisa_tagihan || 0)
                            )
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tanda Tangan Resmi Kertas #2 */}
          <div className="pt-4 sm:pt-8 flex justify-end">
            <div className="text-center text-[10px] sm:text-sm space-y-0.5 sm:space-y-1">
              <p>Bandung, {formatTanggal(today)}</p>
              <p className="font-bold text-[#0F4C36]">Pengurus Utama Bumi Hade RW 11</p>
              <div className="h-10 sm:h-14" />
              <p className="font-semibold">( __________________________ )</p>
            </div>
          </div>
        </div>
        )}
        </>
      )}
    </div>
  );
}
