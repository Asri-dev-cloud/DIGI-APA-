import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Download } from 'lucide-react';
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

  const loadLaporan = async () => {
    setLoading(true);
    try {
      const res = await api.get('/kas/laporan', { params: { start, end } });
      setLaporan(res.data?.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLaporan();
  }, [start, end]);

  const handleDownloadWord = async () => {
    if (!laporan) return;
    try {
      const logoSrc = await fetchLogoDataUrl();
      const pemasukanRows = laporan.laba_rugi.rincian_pemasukan.length
        ? laporan.laba_rugi.rincian_pemasukan
            .map((p) => `<tr><td>${p.kategori}</td><td style="text-align:right;color:#047857;">${formatRupiah(p.total)}</td></tr>`)
            .join('')
        : '<tr><td colspan="2" style="color:#64748b;">Tidak ada pemasukan.</td></tr>';

      const pengeluaranRows = laporan.laba_rugi.rincian_pengeluaran.length
        ? laporan.laba_rugi.rincian_pengeluaran
            .map((k) => `<tr><td>${k.kategori}</td><td style="text-align:right;color:#e11d48;">${formatRupiah(k.total)}</td></tr>`)
            .join('')
        : '<tr><td colspan="2" style="color:#64748b;">Tidak ada pengeluaran.</td></tr>';

      const arusKasRows = laporan.arus_kas_akun
        .map(
          (a) => `
          <tr>
            <td><strong>${a.nama_akun}</strong> (${a.jenis})</td>
            <td style="text-align:right;">${formatRupiah(a.saldo_awal)}</td>
            <td style="text-align:right;color:#047857;">+${formatRupiah(a.masuk)}</td>
            <td style="text-align:right;color:#e11d48;">-${formatRupiah(a.keluar)}</td>
            <td style="text-align:right;"><strong>${formatRupiah(a.saldo_akhir)}</strong></td>
          </tr>`
        )
        .join('');

      const html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8" />
          <title>Laporan Keuangan Bumi Hade</title>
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
            <div style="font-size:13pt;font-weight:bold;text-decoration:underline;color:#0F4C36;">LAPORAN KEUANGAN OPERASIONAL</div>
            <div style="font-size:10pt;color:#436152;">Periode: ${formatTanggal(start)} s/d ${formatTanggal(end)}</div>
          </div>

          <h2>1. Laporan Arus Kas per Dompet / Rekening</h2>
          <table class="data">
            <thead>
              <tr>
                <th>Dompet / Rekening</th>
                <th style="text-align:right;">Saldo Awal</th>
                <th style="text-align:right;">Kas Masuk</th>
                <th style="text-align:right;">Kas Keluar</th>
                <th style="text-align:right;">Saldo Akhir</th>
              </tr>
            </thead>
            <tbody>${arusKasRows}</tbody>
          </table>

          <h2>2. Laba Rugi Operasional</h2>
          <table class="data">
            <thead><tr><th colspan="2">Pemasukan</th></tr></thead>
            <tbody>${pemasukanRows}</tbody>
          </table>
          <table class="data">
            <thead><tr><th colspan="2">Pengeluaran</th></tr></thead>
            <tbody>${pengeluaranRows}</tbody>
          </table>
          <p style="font-weight:bold;font-size:11pt;">Surplus / Defisit Bersih: ${formatRupiah(laporan.laba_rugi.surplus_defisit)}</p>

          <h2>3. Rekap Pesanan &amp; Posisi Hutang Piutang</h2>
          <table class="data">
            <tbody>
              <tr><td>Total Pesanan (${laporan.rekap_pesanan.total_pesanan})</td><td style="text-align:right;font-weight:bold;">${formatRupiah(laporan.rekap_pesanan.total_nilai)}</td></tr>
              <tr><td>Sudah Terbayar (${laporan.rekap_pesanan.sudah_bayar_count} lunas)</td><td style="text-align:right;color:#047857;">${formatRupiah(laporan.rekap_pesanan.total_terbayar)}</td></tr>
              <tr><td>Sisa Tagihan (${laporan.rekap_pesanan.belum_lunas_count} belum lunas)</td><td style="text-align:right;color:#e11d48;">${formatRupiah(laporan.rekap_pesanan.total_sisa_tagihan)}</td></tr>
              <tr><td>Sisa Hutang ke Pihak Luar</td><td style="text-align:right;color:#e11d48;">${formatRupiah(laporan.rekap_hutang_piutang.hutang_aktif)}</td></tr>
              <tr><td>Sisa Piutang (Tagihan Masuk)</td><td style="text-align:right;color:#b45309;">${formatRupiah(laporan.rekap_hutang_piutang.piutang_aktif)}</td></tr>
            </tbody>
          </table>

          <div style="margin-top:36px;text-align:right;">
            <div>Bandung, ${formatTanggal(today)}</div>
            <div style="font-weight:bold;margin-bottom:48px;">Pengurus Utama Bumi Hade RW 11</div>
            <div>( __________________________ )</div>
          </div>
        </body>
        </html>
      `;

      const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan-Keuangan-Bumi-Hade-${start}-${end}.doc`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Laporan Word (.doc) berhasil diunduh.');
    } catch {
      toast.error('Gagal mengunduh laporan Word.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C36] tracking-tight">
            Laporan Keuangan Bumi Hade
          </h1>
          <p className="text-xs sm:text-sm text-[#436152]">
            Pratinjau dokumen laporan resmi A4 siap unduh dalam format Word.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadWord}
            disabled={loading || !laporan}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            Unduh Word (.doc)
          </button>
        </div>
      </div>

      {/* Period Filter Dropdown */}
      <div className="py-3 border-y border-[#D6DFC8] flex flex-wrap items-center gap-3">
        <FilterDropdown
          label="Filter Periode"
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
        <span className="text-xs font-semibold text-[#436152]">
          Periode: <strong className="text-[#0F4C36]">{formatTanggal(start)}</strong> s/d <strong className="text-[#0F4C36]">{formatTanggal(end)}</strong>
        </span>
      </div>

      {loading || !laporan ? (
        <div className="max-w-[794px] mx-auto bg-white border border-[#D6DFC8] p-12 text-center text-sm text-[#577364] shadow-sm">
          Menyusun dokumen laporan A4...
        </div>
      ) : (
        /* Kertas HVS A4 */
        <div className="max-w-[794px] mx-auto bg-white border border-[#D6DFC8] shadow-[0_14px_42px_-10px_rgba(15,76,54,0.16)] px-3.5 sm:px-12 py-5 sm:py-12 space-y-4 sm:space-y-6 text-[#151719]">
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
              Laporan Keuangan Operasional
            </h3>
            <p className="text-[10px] sm:text-xs text-[#436152]">
              Periode: {formatTanggal(start)} s/d {formatTanggal(end)}
            </p>
          </div>

          {/* 1. Arus Kas per Dompet */}
          <div className="space-y-1.5 sm:space-y-2.5">
            <h4 className="font-display text-[11px] sm:text-sm font-extrabold text-[#0F4C36]">
              1. Laporan Arus Kas per Dompet / Rekening
            </h4>
            <MobileScrollHint className="rounded-lg border border-pink-100" />
            <div className="overflow-x-auto">
              <table className="w-full text-[9px] sm:text-sm text-left border border-slate-300 border-collapse">
                <thead className="bg-slate-100 text-[8px] sm:text-[11px] font-bold uppercase text-[#0F4C36]">
                  <tr>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2">Dompet / Rekening</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Saldo Awal</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Masuk</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Keluar</th>
                    <th className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">Saldo Akhir</th>
                  </tr>
                </thead>
                <tbody>
                  {laporan.arus_kas_akun.map((a) => (
                    <tr key={a.id}>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 font-semibold text-slate-900 leading-tight">
                        {a.nama_akun}{' '}
                        <span className="hidden sm:inline text-[11px] font-normal text-slate-500">({a.jenis})</span>
                      </td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right whitespace-nowrap">{formatRupiah(a.saldo_awal)}</td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right text-emerald-700 font-semibold whitespace-nowrap">+{formatRupiah(a.masuk)}</td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right text-rose-600 font-semibold whitespace-nowrap">-{formatRupiah(a.keluar)}</td>
                      <td className="border border-slate-300 px-1.5 sm:px-3 py-1.5 sm:py-2 text-right font-extrabold text-[#0F4C36] whitespace-nowrap">{formatRupiah(a.saldo_akhir)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Laba Rugi */}
          <div className="space-y-1.5 sm:space-y-2.5">
            <h4 className="font-display text-[11px] sm:text-sm font-extrabold text-[#0F4C36]">
              2. Laporan Laba Rugi Operasional
            </h4>
            <div className="border border-slate-300 p-3 sm:p-4 space-y-1.5 sm:space-y-2 text-[10px] sm:text-sm">
              <p className="text-[9px] sm:text-[11px] font-bold uppercase text-emerald-700">Pemasukan</p>
              {laporan.laba_rugi.rincian_pemasukan.length === 0 ? (
                <p className="text-[10px] sm:text-xs text-slate-400">Tidak ada pemasukan.</p>
              ) : (
                laporan.laba_rugi.rincian_pemasukan.map((p) => (
                  <div key={p.kategori} className="flex justify-between gap-2">
                    <span>{p.kategori}</span>
                    <span className="font-bold text-emerald-700 whitespace-nowrap">{formatRupiah(p.total)}</span>
                  </div>
                ))
              )}

              <p className="text-[9px] sm:text-[11px] font-bold uppercase text-rose-700 pt-1.5 sm:pt-2">Pengeluaran</p>
              {laporan.laba_rugi.rincian_pengeluaran.length === 0 ? (
                <p className="text-[10px] sm:text-xs text-slate-400">Tidak ada pengeluaran.</p>
              ) : (
                laporan.laba_rugi.rincian_pengeluaran.map((k) => (
                  <div key={k.kategori} className="flex justify-between gap-2">
                    <span>{k.kategori}</span>
                    <span className="font-bold text-rose-600 whitespace-nowrap">{formatRupiah(k.total)}</span>
                  </div>
                ))
              )}

              <div className="pt-2 border-t border-slate-300 flex justify-between items-center">
                <span className="font-extrabold text-[#0F4C36]">Surplus / Defisit Bersih</span>
                <span className={`font-extrabold text-xs sm:text-base ${laporan.laba_rugi.surplus_defisit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {formatRupiah(laporan.laba_rugi.surplus_defisit)}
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
    </div>
  );
}
