import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../lib/klienApi';
import KalenderInput from './KalenderInput';
import MobileScrollHint from './MobileScrollHint';

function formatKgZero(value) {
  const num = Number(value || 0);
  return num.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

export default function LaporanRekapBankSampah({
  startDate: propStartDate,
  endDate: propEndDate,
  onStartDateChange,
  onEndDateChange,
}) {
  const today = todayYmd();
  const [localStart, setLocalStart] = useState(`${today.slice(0, 7)}-01`);
  const [localEnd, setLocalEnd] = useState(today);
  const startDate = propStartDate || localStart;
  const endDate = propEndDate || localEnd;

  const setStartDate = (val) => {
    if (onStartDateChange) onStartDateChange(val);
    else setLocalStart(val);
    if (val && endDate && val > endDate) {
      if (onEndDateChange) onEndDateChange(val);
      else setLocalEnd(val);
    }
  };

  const setEndDate = (val) => {
    if (onEndDateChange) onEndDateChange(val);
    else setLocalEnd(val);
    if (val && startDate && val < startDate) {
      if (onStartDateChange) onStartDateChange(val);
      else setLocalStart(val);
    }
  };

  const tahun = Number(String(startDate).slice(0, 4)) || new Date().getFullYear();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const reqIdRef = useRef(0);

  const loadRekap = async () => {
    const myId = ++reqIdRef.current;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/kas/laporan/bank-sampah-rekap', {
        params: { tahun, start: startDate, end: endDate },
      });
      if (myId !== reqIdRef.current) return;
      setData(res.data?.data || null);
    } catch (err) {
      if (myId !== reqIdRef.current) return;
      const msg = getApiErrorMessage(err, 'Gagal memuat rekapitulasi Bank Sampah.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      if (myId === reqIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    loadRekap();
  }, [startDate, endDate]);

  const items = data?.items || [];
  const totalTahunan = data?.total_tahunan || {
    per_kategori: {},
    total_berat: 0,
    total_nominal: 0,
    jumlah_transaksi: 0,
  };

  const filteredItems = useMemo(
    () => items.filter((it) => Number(it.total_berat || 0) > 0),
    [items]
  );

  const totalSatuanLabel = useMemo(() => {
    const unitMap = new Map();
    for (const it of filteredItems) {
      const sat = it.satuan || 'kg';
      unitMap.set(sat, (unitMap.get(sat) || 0) + Number(it.total_berat || 0));
    }
    if (unitMap.size === 0) return `${formatKgZero(totalTahunan.total_berat)} kg`;
    return Array.from(unitMap.entries())
      .map(([sat, val]) => `${formatKgZero(val)} ${sat}`)
      .join(' + ');
  }, [filteredItems, totalTahunan.total_berat]);

  const handleExportExcel = async () => {
    if (downloadingExcel || !data) return;
    setDownloadingExcel(true);
    try {
      const res = await api.get('/kas/laporan/bank-sampah-rekap/excel', {
        params: { tahun, start: startDate, end: endDate },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Rekap-Bank-Sampah-${startDate}-sd-${endDate}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Rekap Bank Sampah (Excel) berhasil diunduh.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal mengekspor Excel.'));
    } finally {
      setDownloadingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (downloadingPdf || !data) return;
    setDownloadingPdf(true);
    try {
      const res = await api.get('/kas/laporan/bank-sampah-rekap/pdf', {
        params: { tahun, start: startDate, end: endDate },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Rekap-Bank-Sampah-${startDate}-sd-${endDate}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Rekap Bank Sampah (PDF) berhasil diunduh.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal mengekspor PDF.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Filter Tahun, Bulan, Dari Tanggal - Sampai Tanggal & Export */}
      <div className="no-print bg-white border border-[#D6DFC8] p-3.5 sm:p-4 shadow-2xs space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-3">
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-end gap-2.5 sm:gap-3">
            {/* Dari Tanggal */}
            <div>
              <label className="block text-[11px] font-bold text-[#436152] mb-1">
                Dari Tanggal
              </label>
              <KalenderInput value={startDate} onChange={setStartDate} />
            </div>

            {/* Sampai Tanggal */}
            <div>
              <label className="block text-[11px] font-bold text-[#436152] mb-1">
                Sampai Tanggal
              </label>
              <KalenderInput value={endDate} onChange={setEndDate} />
            </div>
          </div>

          {/* Tombol Export Excel / PDF */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={loading || !data || downloadingExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#A3D929]" />
              <span>{downloadingExcel ? 'Menyiapkan...' : 'Export Excel'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={loading || !data || downloadingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{downloadingPdf ? 'Menyiapkan...' : 'Export PDF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Kertas HVS A4: Laporan Rekapitulasi Bank Sampah */}
      {loading ? (
        <div className="max-w-[794px] mx-auto bg-white border border-[#D6DFC8] p-12 text-center text-sm text-[#577364] shadow-sm">
          Menyusun rekapitulasi Bank Sampah...
        </div>
      ) : errorMsg || !data ? (
        <div className="max-w-[794px] mx-auto bg-white border border-[#D6DFC8] p-10 text-center space-y-3 shadow-sm">
          <p className="text-sm font-bold text-rose-600">
            {errorMsg || 'Data rekapitulasi Bank Sampah belum tersedia.'}
          </p>
          <button
            type="button"
            onClick={loadRekap}
            className="px-5 py-2 rounded-full bg-[#0F4C36] hover:bg-[#146346] text-white text-xs font-extrabold"
          >
            Muat Ulang Data
          </button>
        </div>
      ) : (
        <div className="hvs-sheet max-w-[794px] mx-auto bg-white border border-[#D6DFC8] shadow-[0_14px_42px_-10px_rgba(15,76,54,0.16)] px-3.5 sm:px-10 py-5 sm:py-10 space-y-4 sm:space-y-6 text-[#151719]">
          {/* Kop Laporan Resmi */}
          <div>
            <div className="grid grid-cols-[44px_1fr_44px] sm:grid-cols-[80px_1fr_80px] items-center gap-2.5 sm:gap-4 pb-2.5 sm:pb-3 border-b-[2px] sm:border-b-[3px] border-[#0F4C36]">
              <img
                src="/bh%201.png"
                alt="Logo Bumi Hade"
                className="w-11 h-11 sm:w-20 sm:h-20 object-contain shrink-0"
              />
              <div className="text-center min-w-0">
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
              <div aria-hidden="true" />
            </div>
            <div className="border-b border-[#0F4C36] mt-0.5" />
          </div>

          {/* Judul Dokumen */}
          <div className="text-center space-y-0.5 sm:space-y-1">
            <h3 className="font-display text-xs sm:text-base font-extrabold uppercase underline underline-offset-4 text-[#0F4C36]">
              Laporan Rekapitulasi Bank Sampah
            </h3>
            <p className="text-[10px] sm:text-xs text-[#436152]">
              Periode: <strong>{formatTanggal(startDate)}</strong> s/d <strong>{formatTanggal(endDate)}</strong>
            </p>
          </div>

          <MobileScrollHint className="rounded-lg border border-emerald-100" />

          <div className="overflow-x-auto">
            <table className="w-full text-[10px] sm:text-xs border border-slate-300 border-collapse">
              <thead>
                <tr className="bg-slate-100 text-[#0F4C36]">
                  <th className="border border-slate-300 px-2 py-2 text-center w-9">No</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left whitespace-nowrap">Kode</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center whitespace-nowrap">Kategori</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left whitespace-nowrap">Nama Item Sampah</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right whitespace-nowrap">Harga/Item</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center whitespace-nowrap">Setoran</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right whitespace-nowrap bg-emerald-50/70">
                    Total Berat / Qty
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right whitespace-nowrap bg-emerald-50/70">
                    Total Nilai (Rp)
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="border border-slate-300 px-4 py-8 text-center text-slate-400">
                      Belum ada setoran sampah pada periode {formatTanggal(startDate)} s/d {formatTanggal(endDate)}.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((it, idx) => (
                    <tr key={it.key} className={it.total_berat > 0 ? 'bg-white' : 'bg-slate-50/50'}>
                      <td className="border border-slate-300 px-2 py-1.5 text-center text-[#436152]">{idx + 1}</td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-[#436152] whitespace-nowrap">
                        {it.kode}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center text-[#436152] whitespace-nowrap">
                        {it.kategori_utama}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-[#0F4C36] whitespace-nowrap">
                        {it.nama_item}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-right whitespace-nowrap">
                        {formatRupiah(it.harga_warga)}
                        <span className="text-[10px] text-slate-400">/{it.satuan}</span>
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center text-[#436152]">
                        {it.jumlah_transaksi}x
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-right font-extrabold text-[#0F4C36] whitespace-nowrap bg-emerald-50/30">
                        {formatKgZero(it.total_berat)} {it.satuan || 'kg'}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-right font-bold text-[#0F4C36] whitespace-nowrap bg-emerald-50/30">
                        {formatRupiah(it.total_nominal)}
                      </td>
                    </tr>
                  ))
                )}
                <tr className="bg-[#EBF5D6] font-extrabold text-[#0F4C36]">
                  <td colSpan={6} className="border border-slate-300 px-3 py-2 text-right uppercase">
                    Total Periode Terpilih
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 text-right whitespace-nowrap">
                    {totalSatuanLabel}
                  </td>
                  <td className="border border-slate-300 px-2.5 py-2 text-right whitespace-nowrap">
                    {formatRupiah(totalTahunan.total_nominal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Tanda Tangan Resmi */}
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
    </div>
  );
}
