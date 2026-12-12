import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Wallet,
  ClipboardList,
  ShoppingCart,
  Recycle,
  ArrowUpRight,
  ArrowDownRight,
  ArrowLeftRight,
  FileBarChart2,
  TrendingUp,
  TrendingDown,
  BellRing,
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { api, formatRupiah, formatTanggal, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';
import patternGinkgoHijau from '../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../components/FilterDropdown';

export default function HalamanDashboard() {
  const { user, hasModule } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('chart'); // chart | dompet | aktivitas
  const [activeSaldoUnit, setActiveSaldoUnit] = useState(null); // null | 'MART' | 'BANK_SAMPAH'

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data?.data))
      .catch((err) => toast.error(getApiErrorMessage(err, 'Gagal memuat dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-8 w-64 bg-[#E2E6D8] rounded-xl" />
        <div className="h-56 bg-white rounded-3xl border border-[#E2E6D8]" />
        <div className="h-72 bg-white rounded-3xl border border-[#E2E6D8]" />
      </div>
    );
  }

  const r = data?.ringkasan || {};
  const masuk = Number(r.masuk_bulan_ini || 0);
  const keluar = Number(r.keluar_bulan_ini || 0);
  const totalArus = masuk + keluar;
  const pctMasuk = totalArus > 0 ? Math.round((masuk / totalArus) * 100) : 0;
  const pctKeluar = totalArus > 0 ? 100 - pctMasuk : 0;
  const surplus = masuk - keluar;
  const chartData = data?.chart_7_hari || [];
  const hasChartActivity = chartData.some((d) => Number(d.masuk || 0) > 0 || Number(d.keluar || 0) > 0);
  const akunList = data?.akun || [];
  const akunMart = akunList.filter((a) => (a.unit_usaha ? a.unit_usaha === 'MART' : !/sampah/i.test(String(a.nama_akun || ''))));
  const akunBankSampah = akunList.filter((a) => (a.unit_usaha ? a.unit_usaha === 'BANK_SAMPAH' : /sampah/i.test(String(a.nama_akun || ''))));
  const saldoMart = data?.ringkasan_unit?.mart?.saldo ?? akunMart.reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0);
  const saldoBankSampah = data?.ringkasan_unit?.bank_sampah?.saldo ?? akunBankSampah.reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0);

  const formatYAxis = (v) => {
    const num = Number(v || 0);
    if (num === 0) return 'Rp 0';
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1)}jt`;
    if (num >= 1000) return `${Math.round(num / 1000)}rb`;
    return `Rp ${num}`;
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#151719]">Ringkasan Usaha — BUMI HADE</h1>
          <p className="text-xs sm:text-sm text-[#436152]">
            Halo, <span className="italic font-semibold text-[#0F4C36]">{user?.nama}</span> • Pantau kas, pesanan, POS panen & bank sampah.
          </p>
        </div>
      </div>

      {/* Hero Section: Lime Saldo Card + Right Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Lime Saldo Card */}
        <div className="lg:col-span-7 bg-[#A3D929] text-[#0F4C36] rounded-3xl p-6 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
            style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
          />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C36]/80">
                Total Saldo Aktif (Mart + Tabungan)
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
                {formatRupiah(r.total_saldo_kas)}
              </p>
              <p className="text-[11px] font-semibold text-[#0F4C36]/75 mt-1">
                Gabungan dompet belanja Mart &amp; dompet tabungan Bank Sampah
              </p>
            </div>
          </div>

          <div className="relative z-10 my-5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span>Rasio Arus Kas Bulan Ini</span>
              <span>{pctMasuk}% Masuk • {pctKeluar}% Keluar</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/50 overflow-hidden">
              <div className="h-full bg-[#0F4C36] rounded-full transition-all" style={{ width: `${pctMasuk}%` }} />
            </div>
          </div>

          {/* 4 Quick Action Circles */}
          <div className="relative z-10 grid grid-cols-4 gap-2 pt-1">
            <Link to={hasModule('KAS') ? '/kas/pesanan' : '/dashboard'} className="flex flex-col items-center gap-1.5 group">
              <div className="w-11 h-11 rounded-full bg-[#0F4C36] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <ClipboardList className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-center leading-tight">Pesanan</span>
            </Link>
            <button
              type="button"
              onClick={() => setActiveSaldoUnit((prev) => (prev === 'MART' ? null : 'MART'))}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center shadow-xs group-hover:scale-105 transition-all ${
                  activeSaldoUnit === 'MART'
                    ? 'bg-[#0F4C36] text-white ring-2 ring-white'
                    : 'bg-white/85 text-[#0F4C36]'
                }`}
              >
                <ShoppingCart className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-center leading-tight">Saldo Buruan Hade</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSaldoUnit((prev) => (prev === 'BANK_SAMPAH' ? null : 'BANK_SAMPAH'))}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center shadow-xs group-hover:scale-105 transition-all ${
                  activeSaldoUnit === 'BANK_SAMPAH'
                    ? 'bg-[#0F4C36] text-white ring-2 ring-white'
                    : 'bg-white/85 text-[#0F4C36]'
                }`}
              >
                <Recycle className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-center leading-tight">Saldo Bank Sampah</span>
            </button>
            <Link to={hasModule('KAS') ? '/kas/laporan' : '/dashboard'} className="flex flex-col items-center gap-1.5 group">
              <div className="w-11 h-11 rounded-full bg-white/85 text-[#0F4C36] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                <FileBarChart2 className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-center leading-tight">Laporan</span>
            </Link>
          </div>

          {activeSaldoUnit && (
            <div className="relative z-10 mt-4 rounded-2xl bg-white/85 backdrop-blur-[2px] p-4 space-y-2.5 border border-white/60 shadow-xs">
              <div className="flex items-center justify-between gap-2 border-b border-[#0F4C36]/15 pb-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F4C36]/75">
                    {activeSaldoUnit === 'MART' ? 'Saldo Buruan Hade (Mart)' : 'Saldo Bank Sampah'}
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold text-[#0F4C36]">
                    {formatRupiah(activeSaldoUnit === 'MART' ? saldoMart : saldoBankSampah)}
                  </p>
                </div>
                {hasModule('KAS') && (
                  <Link
                    to="/kas/dompet"
                    className="text-[11px] font-extrabold text-[#0F4C36] underline underline-offset-2"
                  >
                    Kelola Dompet ›
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(activeSaldoUnit === 'MART' ? akunMart : akunBankSampah).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl bg-[#FAF7E8]/90 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0F4C36] truncate">{a.nama_akun}</p>
                      <p className="text-[10px] font-bold text-[#577364]">{a.jenis}</p>
                    </div>
                    <p className="text-xs sm:text-sm font-extrabold text-[#0F4C36] shrink-0">
                      {formatRupiah(a.saldo_saat_ini)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Summary Column */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="divide-y divide-[#D6DFC8] flex-1 flex flex-col justify-center">
            <div className="py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-100/80 text-emerald-700 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#151719]">Pemasukan</p>
                  <p className="text-[11px] text-[#577364]">Bulan Ini</p>
                </div>
              </div>
              <p className="text-base font-extrabold text-[#151719]">{formatRupiah(masuk)}</p>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-rose-100/80 text-rose-600 flex items-center justify-center">
                  <TrendingDown className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#151719]">Pengeluaran</p>
                  <p className="text-[11px] text-[#577364]">Bulan Ini</p>
                </div>
              </div>
              <p className="text-base font-extrabold text-rose-600">{formatRupiah(keluar)}</p>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${surplus >= 0 ? 'bg-[#EBF5D6] text-[#0F4C36]' : 'bg-rose-100 text-rose-700'}`}>
                  {surplus >= 0 ? 'Surplus' : 'Defisit'}
                </span>
                <span className="text-xs font-semibold text-[#436152]">Laba / Rugi Bersih</span>
              </div>
              <p className="text-base font-extrabold text-[#151719]">{formatRupiah(surplus)}</p>
            </div>
          </div>

          {/* 4 Pillar Quick Badges */}
          <div className="grid grid-cols-2 gap-2.5">
            <Link to="/kas/pesanan" className="bg-white rounded-2xl border border-[#E2E6D8] hover:border-[#A3D929] p-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Pesanan Belum Lunas</p>
                <p className="text-sm font-extrabold text-[#0F4C36]">{formatRupiah(r.total_tagihan_pesanan)}</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                {r.jumlah_pesanan_belum_lunas || 0}
              </span>
            </Link>

            <Link to="/kas/pesanan?tab=riwayat" className="bg-white rounded-2xl border border-[#E2E6D8] hover:border-[#A3D929] p-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Omzet POS Hari Ini</p>
                <p className="text-sm font-extrabold text-[#0F4C36]">{formatRupiah(r.omzet_pos_hari_ini)}</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#EBF5D6] text-[#0F4C36] text-[11px] font-bold">
                {r.jumlah_transaksi_pos_hari_ini || 0}
              </span>
            </Link>

            <Link to="/bank-sampah/setoran" className="bg-white rounded-2xl border border-[#E2E6D8] hover:border-[#A3D929] p-3 col-span-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Recycle className="w-4 h-4 text-[#0F4C36]" />
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Total Tabungan Warga (Bank Sampah)</p>
                  <p className="text-sm font-extrabold text-[#0F4C36]">{formatRupiah(r.total_tabungan_warga)}</p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#436152] flex items-center gap-1">
                <BellRing className="w-3.5 h-3.5 text-amber-600" />
                Tagihan ({(data?.tagihan_belum_bayar || []).length})
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Filter Tampilan Ringkasan */}
      <div className="flex items-center gap-3">
        <FilterDropdown
          label="Tampilan"
          activeCount={activeTab !== 'chart' ? 1 : 0}
          onReset={() => setActiveTab('chart')}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
              Pilih Tampilan
            </p>
            <div className="flex flex-col gap-1.5">
              {[
                { key: 'chart', label: 'Arus Kas' },
                { key: 'dompet', label: `Saldo Dompet (${(data?.akun || []).length})` },
                { key: 'aktivitas', label: `Aktivitas Terbaru (${(data?.transaksi_terbaru || []).length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === t.key
                      ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                      : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </FilterDropdown>
        <span className="text-xs font-semibold text-[#577364]">
          {activeTab === 'chart'
            ? 'Arus Kas'
            : activeTab === 'dompet'
            ? `Saldo Dompet (${(data?.akun || []).length})`
            : `Aktivitas Terbaru (${(data?.transaksi_terbaru || []).length})`}
        </span>
      </div>

      {/* Tab Content */}
      {activeTab === 'chart' && (
        <div className="bg-white rounded-3xl border border-[#E2E6D8] p-5 sm:p-6 shadow-xs">
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#151719]">Grafik Tren Arus Kas (7 Hari Terakhir)</h2>
              <p className="text-xs text-[#436152]">Perbandingan uang masuk vs uang keluar Bumi Hade.</p>
            </div>
            {!hasChartActivity && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#EEF1E6] text-[#436152] text-[11px] font-semibold self-start">
                Belum ada transaksi 7 hari terakhir
              </span>
            )}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="masukGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF1E6" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  domain={[0, (dataMax) => (dataMax > 0 ? Math.ceil(dataMax * 1.1) : 100000)]}
                  tickFormatter={formatYAxis}
                />
                <Tooltip formatter={(v) => formatRupiah(v)} />
                <Area type="monotone" dataKey="masuk" name="Pemasukan" stroke="#059669" strokeWidth={2.5} fill="url(#masukGrad)" />
                <Area type="monotone" dataKey="keluar" name="Pengeluaran" stroke="#e11d48" strokeWidth={2} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'dompet' && (
        (data?.akun || []).length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E2E6D8] p-6 text-center text-sm text-slate-500">
            Belum ada dompet atau rekening terdaftar.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.akun.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl border border-[#E2E6D8] p-4 shadow-xs">
                <p className="text-xs font-bold text-[#436152]">{a.jenis}</p>
                <p className="font-extrabold text-[#151719] text-sm mt-1">{a.nama_akun}</p>
                <p className="text-lg font-extrabold text-[#0F4C36] mt-3">{formatRupiah(a.saldo_saat_ini)}</p>
              </div>
            ))}
          </div>
        )
      )}

      {activeTab === 'aktivitas' && (
        <div className="bg-white rounded-3xl border border-[#E2E6D8] p-5 shadow-xs">
          {(data?.transaksi_terbaru || []).length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">Belum ada transaksi kas.</p>
          ) : (
            <div className="divide-y divide-[#EEF1E6]">
              {data.transaksi_terbaru.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${t.jenis === 'MASUK'
                        ? 'bg-emerald-100 text-emerald-700'
                        : t.jenis === 'KELUAR'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-sky-100 text-sky-700'
                        }`}
                    >
                      {t.jenis === 'MASUK' ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : t.jenis === 'KELUAR' ? (
                        <ArrowDownRight className="w-4 h-4" />
                      ) : (
                        <ArrowLeftRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#151719] truncate">{t.kategori_kas}</p>
                      <p className="text-xs text-[#436152] truncate">
                        {formatTanggal(t.tanggal)} • {t.nama_akun}
                      </p>
                    </div>
                  </div>
                  <p className={`text-sm font-extrabold shrink-0 ${t.jenis === 'MASUK' ? 'text-emerald-700' : t.jenis === 'KELUAR' ? 'text-rose-600' : 'text-sky-700'}`}>
                    {t.jenis === 'MASUK' ? '+' : t.jenis === 'KELUAR' ? '-' : ''} {formatRupiah(t.nominal)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
