import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Download, Printer } from 'lucide-react';
import { api, API_BASE_URL, formatRupiah, getApiErrorMessage, TOKEN_KEY, todayYmd } from '../../lib/klienApi';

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

  const handleDownloadExcel = async () => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`${API_BASE_URL}/kas/laporan/excel?start=${start}&end=${end}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Gagal mengunduh file.');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan-Bumi-Hade-${start}-${end}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Gagal mengunduh laporan Excel.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Laporan Keuangan Bumi Hade</h1>
          <p className="text-sm text-slate-500">Arus Kas per Dompet, Laba Rugi Operasional, Rekap Pesanan & Hutang Piutang.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
          >
            <Download className="w-4 h-4" />
            Export Excel (.xlsx)
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold"
          >
            <Printer className="w-4 h-4" />
            Cetak Laporan
          </button>
        </div>
      </div>

      {/* Period Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 no-print">
        <label className="text-xs font-bold text-slate-700">Periode:</label>
        <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm" />
        <span className="text-xs text-slate-500">s/d</span>
        <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm" />
      </div>

      {loading || !laporan ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Menyusun laporan...</div>
      ) : (
        <div className="space-y-6">
          {/* Print Header */}
          <div className="hidden print-only border-b pb-3 mb-4">
            <h1 className="text-xl font-bold">LAPORAN KEUANGAN BUMI HADE</h1>
            <p className="text-sm">Periode: {start} s/d {end}</p>
          </div>

          {/* Arus Kas per Dompet */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">1. Laporan Arus Kas per Dompet / Rekening</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Dompet / Rekening</th>
                    <th className="px-4 py-3 text-right">Saldo Awal</th>
                    <th className="px-4 py-3 text-right">Kas Masuk</th>
                    <th className="px-4 py-3 text-right">Kas Keluar</th>
                    <th className="px-4 py-3 text-right">Saldo Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {laporan.arus_kas_akun.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-bold text-slate-900">{a.nama_akun} <span className="text-xs font-normal text-slate-500">({a.jenis})</span></td>
                      <td className="px-4 py-3 text-right">{formatRupiah(a.saldo_awal)}</td>
                      <td className="px-4 py-3 text-right text-emerald-700 font-semibold">+{formatRupiah(a.masuk)}</td>
                      <td className="px-4 py-3 text-right text-rose-600 font-semibold">-{formatRupiah(a.keluar)}</td>
                      <td className="px-4 py-3 text-right font-extrabold text-slate-900">{formatRupiah(a.saldo_akhir)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Laba Rugi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="text-base font-bold text-slate-900">2. Laba Rugi Operasional</h2>
              <div className="space-y-2 text-sm">
                <p className="text-xs font-bold uppercase text-emerald-700">Pemasukan</p>
                {laporan.laba_rugi.rincian_pemasukan.length === 0 ? (
                  <p className="text-xs text-slate-400">Tidak ada pemasukan.</p>
                ) : (
                  laporan.laba_rugi.rincian_pemasukan.map((p) => (
                    <div key={p.kategori} className="flex justify-between">
                      <span className="text-slate-700">{p.kategori}</span>
                      <span className="font-bold text-emerald-700">{formatRupiah(p.total)}</span>
                    </div>
                  ))
                )}
                <p className="text-xs font-bold uppercase text-rose-700 pt-2">Pengeluaran</p>
                {laporan.laba_rugi.rincian_pengeluaran.length === 0 ? (
                  <p className="text-xs text-slate-400">Tidak ada pengeluaran.</p>
                ) : (
                  laporan.laba_rugi.rincian_pengeluaran.map((k) => (
                    <div key={k.kategori} className="flex justify-between">
                      <span className="text-slate-700">{k.kategori}</span>
                      <span className="font-bold text-rose-600">{formatRupiah(k.total)}</span>
                    </div>
                  ))
                )}
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                <span className="font-extrabold text-slate-900">Surplus / Defisit</span>
                <span className={`text-lg font-extrabold ${laporan.laba_rugi.surplus_defisit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {formatRupiah(laporan.laba_rugi.surplus_defisit)}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-900">3. Rekap Pesanan & Hutang Piutang</h2>
              <div className="p-3.5 rounded-xl bg-slate-50 space-y-1.5 text-sm">
                <p className="font-bold text-slate-800">Rekap Pesanan Periode Ini</p>
                <div className="flex justify-between text-xs">
                  <span>Total Pesanan ({laporan.rekap_pesanan.total_pesanan})</span>
                  <span className="font-bold">{formatRupiah(laporan.rekap_pesanan.total_nilai)}</span>
                </div>
                <div className="flex justify-between text-xs text-emerald-700">
                  <span>Sudah Terbayar ({laporan.rekap_pesanan.sudah_bayar_count} lunas)</span>
                  <span className="font-bold">{formatRupiah(laporan.rekap_pesanan.total_terbayar)}</span>
                </div>
                <div className="flex justify-between text-xs text-rose-600">
                  <span>Sisa Tagihan ({laporan.rekap_pesanan.belum_lunas_count} belum lunas)</span>
                  <span className="font-bold">{formatRupiah(laporan.rekap_pesanan.total_sisa_tagihan)}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 space-y-1.5 text-sm">
                <p className="font-bold text-slate-800">Posisi Hutang & Piutang Aktif</p>
                <div className="flex justify-between text-xs text-rose-600">
                  <span>Sisa Hutang ke Pihak Luar</span>
                  <span className="font-bold">{formatRupiah(laporan.rekap_hutang_piutang.hutang_aktif)}</span>
                </div>
                <div className="flex justify-between text-xs text-amber-700">
                  <span>Sisa Piutang (Tagihan Masuk)</span>
                  <span className="font-bold">{formatRupiah(laporan.rekap_hutang_piutang.piutang_aktif)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
