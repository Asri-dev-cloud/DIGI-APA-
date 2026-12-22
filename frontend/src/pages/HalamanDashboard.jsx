import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Bell,
  ChevronRight,
  FileBarChart2,
  LayoutGrid,
  LogOut,
  Recycle,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, formatRupiah, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';
import { useAutoSync } from '../hooks/useAutoSync';
import { getMenuGroups } from '../lib/menuNavigasi';
import { getThemeByKey } from '../lib/temaGrup';
import patternGinkgoHijau from '../assets/pattern-ginkgo-hijau.jpg';
import bgTabUntukmu from '../assets/bg-tab-untukmu.jpg';
import bgTabKas from '../assets/bg-tab-kas.jpg';
import bgTabBuruan from '../assets/bg-tab-buruan.jpg';
import bgTabSampah from '../assets/bg-tab-sampah.jpg';
import bgTabMaster from '../assets/bg-tab-master.jpg';

const TAB_THEMES = {
  all: {
    ...getThemeByKey('all'),
    backdrop: 'bg-[#B91C1C]',
    bgImage: bgTabUntukmu,
    bgPosition: 'center 35%',
    textMain: 'text-white',
    textSub: 'text-white/85',
    headline: 'Kelola Usaha Warga Lebih Praktis & Transparan',
    subline: 'Pantau kas, pesanan Buruan Sae, dan tabungan Bank Sampah dalam satu layar.',
  },
  kas: {
    ...getThemeByKey('kas'),
    backdrop: 'bg-[#0284C7]',
    bgImage: bgTabKas,
    bgPosition: 'center',
    textMain: 'text-white',
    textSub: 'text-white/90',
    headline: 'Kas, Pesanan & Laporan Keuangan',
    subline: 'Catat arus kas harian, pantau tagihan pesanan, dan cek saldo dompet.',
  },
  pos: {
    ...getThemeByKey('pos'),
    backdrop: 'bg-[#EA580C]',
    bgImage: bgTabBuruan,
    bgPosition: 'center 45%',
    textMain: 'text-white',
    textSub: 'text-white/90',
    headline: 'Buruan Sae Mart — Produk Panen Segar',
    subline: 'Kelola stok sayuran, buah, perikanan, dan olahan KSM warga RW 11.',
  },
  bank_sampah: {
    ...getThemeByKey('bank_sampah'),
    backdrop: 'bg-[#15803D]',
    bgImage: bgTabSampah,
    bgPosition: 'center',
    textMain: 'text-white',
    textSub: 'text-white/90',
    headline: 'Bank Sampah Bersinar RW 11',
    subline: 'Catat setoran sampah warga, kelola tabungan, dan pantau penjualan ke Bank Sampah Bersinar.',
  },
  master: {
    ...getThemeByKey('master'),
    backdrop: 'bg-[#7E22CE]',
    bgImage: bgTabMaster,
    bgPosition: 'center 30%',
    textMain: 'text-white',
    textSub: 'text-white/85',
    headline: 'Data Warga & Kontak',
    subline: 'Kelola database warga dan kontak mitra RW 11.',
  },
};

export default function HalamanDashboard() {
  const { user, hasModule, logout } = useAuth();
  const navigate = useNavigate();
  const outletCtx = useOutletContext();
  const setDashboardThemeKey = outletCtx?.setDashboardThemeKey;
  const [searchParams, setSearchParams] = useSearchParams();
  const validTabs = ['all', 'kas', 'pos', 'bank_sampah', 'master'];
  const tabParam = searchParams.get('tab');
  const initialTab = validTabs.includes(tabParam) ? tabParam : 'all';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState(initialTab);
  const [saldoMode, setSaldoMode] = useState('all'); // 'all' | 'mart' | 'sampah'
  const [chartRange, setChartRange] = useState('auto'); // 'auto' | '7h' | 'bulan'

  useEffect(() => {
    if (tabParam && validTabs.includes(tabParam) && tabParam !== selectedGroup) {
      setSelectedGroup(tabParam);
    }
  }, [tabParam]);

  const selectTab = (key) => {
    setSelectedGroup(key);
    setSearchParams(key === 'all' ? {} : { tab: key }, { replace: true });
  };

  useEffect(() => {
    setDashboardThemeKey?.(selectedGroup);
  }, [selectedGroup, setDashboardThemeKey]);

  const loadDashboard = ({ silent = false } = {}) => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data?.data))
      .catch((err) => {
        if (!silent) toast.error(getApiErrorMessage(err, 'Gagal memuat dashboard.'));
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useAutoSync(() => loadDashboard({ silent: true }), 15000);

  const menuGroups = useMemo(
    () => getMenuGroups({ hasModule }),
    [hasModule]
  );

  const visibleMenuItems = useMemo(() => {
    if (selectedGroup === 'all') {
      return menuGroups.flatMap((g) => g.items.map((item) => ({ ...item, groupKey: g.key })));
    }
    return (menuGroups.find((g) => g.key === selectedGroup)?.items || []).map((item) => ({
      ...item,
      groupKey: selectedGroup,
    }));
  }, [menuGroups, selectedGroup]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-64 bg-[#0F4C36]/20 lg:rounded-2xl" />
        <div className="px-4 lg:px-0 space-y-4">
          <div className="h-32 bg-white rounded-2xl" />
          <div className="h-44 bg-white rounded-2xl" />
        </div>
      </div>
    );
  }

  const r = data?.ringkasan || {};
  const akunList = data?.akun || [];
  const akunMart = akunList.filter((a) =>
    a.unit_usaha ? a.unit_usaha === 'MART' : !/sampah/i.test(String(a.nama_akun || ''))
  );
  const akunSampah = akunList.filter((a) =>
    a.unit_usaha ? a.unit_usaha === 'BANK_SAMPAH' : /sampah/i.test(String(a.nama_akun || ''))
  );

  const unitMart = data?.ringkasan_unit?.mart || {};
  const unitSampah = data?.ringkasan_unit?.bank_sampah || {};

  const saldoMart = Number(
    unitMart.saldo ?? akunMart.reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0)
  );
  const saldoSampah = Number(
    unitSampah.saldo ?? akunSampah.reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0)
  );
  const totalSaldoAktif = Number(r.total_saldo_kas ?? saldoMart + saldoSampah);

  const martMasuk = Number(unitMart.masuk_bulan_ini || 0);
  const martKeluar = Number(unitMart.keluar_bulan_ini || 0);
  const martLaba = martMasuk - martKeluar;

  const sampahMasuk = Number(unitSampah.masuk_bulan_ini || 0);
  const sampahKeluar = Number(unitSampah.keluar_bulan_ini || 0);
  const totalTabunganSampah = Number(r.total_tabungan_warga || 0);

  const splitQrisTunai = (list) => {
    const tunai = list
      .filter((a) => a.jenis === 'TUNAI')
      .reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0);
    const qris = list
      .filter((a) => a.jenis !== 'TUNAI')
      .reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0);
    return { tunai, qris };
  };
  const martSplit = splitQrisTunai(akunMart);
  const sampahSplit = splitQrisTunai(akunSampah);

  const series7Unit =
    saldoMode === 'mart'
      ? data?.chart_7_hari_mart || data?.chart_7_hari || []
      : saldoMode === 'sampah'
        ? data?.chart_7_hari_sampah || data?.chart_7_hari || []
        : data?.chart_7_hari || [];

  const seriesBulanUnit =
    saldoMode === 'mart'
      ? data?.chart_bulan_ini?.mart || series7Unit
      : saldoMode === 'sampah'
        ? data?.chart_bulan_ini?.sampah || series7Unit
        : data?.chart_bulan_ini?.all || series7Unit;

  const has7Activity = series7Unit.some(
    (d) => Number(d.masuk || 0) > 0 || Number(d.keluar || 0) > 0
  );
  const activeChartRange =
    chartRange === 'auto' ? (has7Activity ? '7h' : 'bulan') : chartRange;
  const chartData = activeChartRange === 'bulan' ? seriesBulanUnit : series7Unit;
  const hasChartActivity = chartData.some(
    (d) => Number(d.masuk || 0) > 0 || Number(d.keluar || 0) > 0
  );
  const chartUnitLabel =
    saldoMode === 'mart' ? 'Buruan Sae' : saldoMode === 'sampah' ? 'Bank Sampah' : 'Gabungan Usaha';

  const unpaidCount = Number(r.jumlah_pesanan_belum_lunas || 0);
  const totalMasukBulan = Number(r.masuk_bulan_ini || martMasuk + sampahMasuk);
  const totalKeluarBulan = Number(r.keluar_bulan_ini || martKeluar + sampahKeluar);

  const activeSummary =
    saldoMode === 'mart'
      ? {
          title: 'SALDO AKTIF (BURUAN SAE)',
          saldo: saldoMart,
          subtitle: `QRIS ${formatRupiah(martSplit.qris)} • Tunai ${formatRupiah(martSplit.tunai)}`,
          masuk: martMasuk,
          keluar: martKeluar,
          laba: martLaba,
          panelLabel: 'Ringkasan Buruan Sae Bulan Ini',
        }
      : saldoMode === 'sampah'
        ? {
            title: 'SALDO AKTIF (BANK SAMPAH)',
            saldo: saldoSampah,
            subtitle: `QRIS ${formatRupiah(sampahSplit.qris)} • Tunai ${formatRupiah(sampahSplit.tunai)}`,
            masuk: sampahMasuk,
            keluar: sampahKeluar,
            laba: sampahMasuk - sampahKeluar,
            panelLabel: 'Ringkasan Bank Sampah Bulan Ini',
          }
        : {
            title: 'TOTAL SALDO AKTIF (BURUAN SAE + BANK SAMPAH)',
            saldo: totalSaldoAktif,
            subtitle: `Buruan Sae ${formatRupiah(saldoMart)} • Bank Sampah ${formatRupiah(saldoSampah)}`,
            masuk: totalMasukBulan,
            keluar: totalKeluarBulan,
            laba: totalMasukBulan - totalKeluarBulan,
            panelLabel: 'Ringkasan Usaha Bulan Ini',
          };

  const totalArus = activeSummary.masuk + activeSummary.keluar;
  const masukPct = totalArus > 0 ? Math.round((activeSummary.masuk / totalArus) * 100) : 100;
  const keluarPct = totalArus > 0 ? 100 - masukPct : 0;
  const theme = TAB_THEMES[selectedGroup] || TAB_THEMES.all;

  const formatYAxis = (v) => {
    const num = Number(v || 0);
    if (num === 0) return 'Rp 0';
    if (num >= 1_000_000)
      return `${(num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1)}jt`;
    if (num >= 1000) return `${Math.round(num / 1000)}rb`;
    return `Rp ${num}`;
  };

  return (
    <div className="space-y-4">
      {/* 1. SEAMLESS ALFAGIFT-STYLE COLORED BACKDROP (Full-bleed tanpa space kanan, kiri, dan atas) */}
      <section className={`relative overflow-hidden ${theme.backdrop} shadow-sm transition-colors duration-300`}>
        {/* Background HD Nano Banana / Pattern Hijau SakuBumi per Tab (semua tab ter-render agar pindah tab instan tanpa loading) */}
        {Object.entries(TAB_THEMES).map(([key, item]) => (
          <img
            key={key}
            src={item.bgImage}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="sync"
            fetchPriority={selectedGroup === key ? 'high' : 'low'}
            className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
              selectedGroup === key ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ objectPosition: item.bgPosition || 'center' }}
          />
        ))}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${theme.overlay}`}
        />

        <div className="relative z-10 max-w-7xl mx-auto min-h-[220px] sm:min-h-[300px] lg:min-h-[440px] xl:min-h-[500px] flex flex-col justify-between">
          {/* Top Bar (Lokasi/Unit + Bell + Keluar di Laptop) */}
          <div className="px-4 pt-3.5 pb-3 lg:px-8 lg:pt-5">
            <div className={`flex items-center justify-between gap-3 ${theme.textMain}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-white p-1 shrink-0 shadow-xs flex items-center justify-center">
                  <img src="/bh%201.png" alt="SakuBumi" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0 leading-tight drop-shadow-xs">
                  <p className="text-[10px] opacity-90 font-medium">Unit Usaha Aktif:</p>
                  <p className="text-xs lg:text-sm font-extrabold truncate">SakuBumi • Bumi Hade RW 11</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to="/kas/pesanan"
                  className="relative w-9 h-9 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-xs flex items-center justify-center shrink-0 transition-colors"
                  aria-label="Notifikasi Pesanan"
                >
                  <Bell className="w-4 h-4" />
                  {unpaidCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F06418] text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white">
                      {unpaidCount}
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  title="Keluar dari akun"
                  aria-label="Keluar dari akun"
                  className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl bg-black/25 hover:bg-rose-500/90 hover:text-white backdrop-blur-xs text-xs font-bold transition-colors"
                >
                  <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </div>
            </div>
          </div>

          {/* Horizontal Category Tabs (Menempel di Bawah Gambar) */}
          <div className="flex items-end gap-1 overflow-x-auto no-scrollbar px-4 lg:px-8 pt-1">
            <button
              type="button"
              onClick={() => selectTab('all')}
              className={`flex flex-col items-center gap-1 px-4 py-2 text-[11px] font-extrabold whitespace-nowrap rounded-t-2xl transition-all ${selectedGroup === 'all'
                ? theme.activeTabClass
                : `${theme.textMain} opacity-90 hover:opacity-100 drop-shadow-xs`
                }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Beranda</span>
            </button>

            {menuGroups.map((group) => {
              const Icon = group.icon;
              const isActive = selectedGroup === group.key;
              return (
                <button
                  key={group.key}
                  type="button"
                  onClick={() => selectTab(group.key)}
                  className={`flex flex-col items-center gap-1 px-4 py-2 text-[11px] font-extrabold whitespace-nowrap rounded-t-2xl transition-all ${isActive
                    ? theme.activeTabClass
                    : `${theme.textMain} opacity-90 hover:opacity-100 drop-shadow-xs`
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{group.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto lg:px-8 space-y-4">
      {/* Ringkasan Usaha: Kiri Kartu Saldo Ginkgo, Kanan Pemasukan & Pengeluaran (Hanya di Beranda) */}
      {selectedGroup === 'all' && (
      <section className="px-4 lg:px-0 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* KIRI: Kartu Saldo Ginkgo */}
        <div className={`lg:col-span-6 relative overflow-hidden rounded-3xl ${theme.saldoCardBg} ${theme.saldoCardText} p-5 sm:p-6 shadow-sm transition-colors duration-300 flex flex-col justify-between`}>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35 mix-blend-luminosity"
            style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
          />
          <div className="relative z-10 space-y-5">
            <div>
              <p className={`text-[11px] font-extrabold uppercase tracking-wider ${theme.saldoCardSubText}`}>
                {activeSummary.title}
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1 tabular-nums">
                {formatRupiah(activeSummary.saldo)}
              </p>
              <p className={`text-xs font-semibold mt-1 ${theme.saldoCardSubText}`}>
                {activeSummary.subtitle}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Rasio Arus Kas Bulan Ini</span>
                <span className="tabular-nums">{masukPct}% Masuk • {keluarPct}% Keluar</span>
              </div>
              <div className={`h-2.5 w-full rounded-full ${theme.saldoTrackBg} overflow-hidden`}>
                <div
                  className={`h-full rounded-full ${theme.saldoTrackFill} transition-all duration-500`}
                  style={{ width: `${masukPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSaldoMode('all')}
                className="group flex flex-col items-center gap-1.5 text-center"
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-sm transition-transform group-hover:scale-105 ${saldoMode === 'all' ? 'bg-[#EC4899] text-white ring-2 ring-white' : 'bg-white/95 group-hover:bg-white text-[#EC4899]'}`}>
                  <Wallet className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold leading-tight">Gabungan</span>
              </button>

              <button
                type="button"
                onClick={() => setSaldoMode('mart')}
                className="group flex flex-col items-center gap-1.5 text-center"
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-sm transition-transform group-hover:scale-105 ${saldoMode === 'mart' ? 'bg-[#EC4899] text-white ring-2 ring-white' : 'bg-white/95 group-hover:bg-white text-[#EC4899]'}`}>
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold leading-tight">Saldo Buruan Sae</span>
              </button>

              <button
                type="button"
                onClick={() => setSaldoMode('sampah')}
                className="group flex flex-col items-center gap-1.5 text-center"
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-sm transition-transform group-hover:scale-105 ${saldoMode === 'sampah' ? 'bg-[#EC4899] text-white ring-2 ring-white' : 'bg-white/95 group-hover:bg-white text-[#EC4899]'}`}>
                  <FileBarChart2 className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold leading-tight">Saldo Bank Sampah</span>
              </button>
            </div>
          </div>
        </div>

        {/* KANAN: Pemasukan, Pengeluaran, Laba/Rugi & Info Unit (Tanpa Kotak, Garis Pemisah Saja) */}
        <div className="lg:col-span-6 flex flex-col justify-between divide-y divide-slate-200/70">
          <div className="pb-2.5 flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#151719]">{activeSummary.panelLabel}</p>
            <Link
              to={saldoMode === 'sampah' ? '/bank-sampah/setoran' : '/kas/dompet'}
              className="text-[11px] font-extrabold text-[#EC4899] hover:underline"
            >
              {saldoMode === 'sampah' ? 'Buka Bank Sampah ›' : 'Kelola Dompet ›'}
            </Link>
          </div>

          <div className="py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#151719]">Pemasukan</p>
                <p className="text-[10px] text-slate-500">Bulan Ini</p>
              </div>
            </div>
            <p className="text-sm sm:text-base font-extrabold text-[#151719] tabular-nums">
              {formatRupiah(activeSummary.masuk)}
            </p>
          </div>

          <div className="py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                <TrendingDown className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#151719]">Pengeluaran</p>
                <p className="text-[10px] text-slate-500">Bulan Ini</p>
              </div>
            </div>
            <p className="text-sm sm:text-base font-extrabold text-rose-600 tabular-nums">
              {formatRupiah(activeSummary.keluar)}
            </p>
          </div>

          {saldoMode !== 'sampah' && (
            <div className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${activeSummary.laba >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  {activeSummary.laba >= 0 ? 'Surplus' : 'Defisit'}
                </span>
                <p className="text-xs font-semibold text-slate-600">Laba / Rugi Bersih</p>
              </div>
              <p className={`text-sm sm:text-base font-extrabold tabular-nums ${activeSummary.laba >= 0 ? 'text-[#151719]' : 'text-rose-600'}`}>
                {activeSummary.laba < 0 ? '-' : ''}{formatRupiah(Math.abs(activeSummary.laba))}
              </p>
            </div>
          )}

          {saldoMode === 'sampah' ? (
            <Link
              to="/bank-sampah/penarikan"
              className="py-3 flex items-center justify-between gap-2 hover:opacity-80 transition-opacity"
            >
              <div className="flex items-center gap-2.5">
                <Recycle className="w-4 h-4 text-[#15803D] shrink-0" />
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">Total Tabungan Warga (Bank Sampah)</p>
                  <p className="text-sm font-extrabold text-[#151719] tabular-nums">{formatRupiah(totalTabunganSampah)}</p>
                </div>
              </div>
              <span className="text-xs font-bold text-slate-600 shrink-0">{r.jumlah_warga_aktif || 0} Warga Aktif</span>
            </Link>
          ) : (
            <>
              <div className="py-3 grid grid-cols-2 divide-x divide-slate-200/70">
                <Link
                  to="/kas/pesanan"
                  className="pr-3 flex items-center justify-between gap-2 hover:opacity-80 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-slate-500 truncate">Pesanan Belum Lunas</p>
                    <p className="text-sm font-extrabold text-[#151719] tabular-nums mt-0.5">
                      {formatRupiah(r.total_tagihan_pesanan)}
                    </p>
                  </div>
                  <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                    {unpaidCount}
                  </span>
                </Link>

                <Link
                  to="/kas/pesanan"
                  className="pl-3 flex items-center justify-between gap-2 hover:opacity-80 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-slate-500 truncate">Omzet Pesanan Hari Ini</p>
                    <p className="text-sm font-extrabold text-[#151719] tabular-nums mt-0.5">
                      {formatRupiah(r.omzet_pos_hari_ini)}
                    </p>
                  </div>
                  <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                    {r.jumlah_transaksi_pos_hari_ini || 0}
                  </span>
                </Link>
              </div>

              {saldoMode === 'all' && (
                <Link
                  to="/bank-sampah/penarikan"
                  className="py-3 flex items-center justify-between gap-2 hover:opacity-80 transition-opacity"
                >
                  <div className="flex items-center gap-2.5">
                    <Recycle className="w-4 h-4 text-[#15803D] shrink-0" />
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Total Tabungan Warga (Bank Sampah)</p>
                      <p className="text-sm font-extrabold text-[#151719] tabular-nums">{formatRupiah(totalTabunganSampah)}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-600 shrink-0">{r.jumlah_warga_aktif || 0} Warga Aktif</span>
                </Link>
              )}
            </>
          )}
        </div>
      </section>
      )}

      {/* Konten Tab BERANDA: Grafik Arus Kas */}
      {selectedGroup === 'all' && (
        <section className="bg-white border-y sm:border border-slate-200/70 sm:rounded-2xl overflow-hidden shadow-2xs p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold text-[#151719]">
                Grafik {chartUnitLabel} ({activeChartRange === 'bulan' ? 'Bulan Ini' : '7 Hari'})
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Tren uang masuk vs uang keluar {activeChartRange === 'bulan' ? 'bulan berjalan' : '7 hari terakhir'}.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!hasChartActivity && (
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                  Belum ada transaksi
                </span>
              )}
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setChartRange('7h')}
                  className={`px-2.5 py-1 rounded-lg transition-colors ${activeChartRange === '7h' ? 'bg-[#EC4899] text-white shadow-2xs' : 'text-slate-600 hover:text-[#151719]'}`}
                >
                  7 Hari
                </button>
                <button
                  type="button"
                  onClick={() => setChartRange('bulan')}
                  className={`px-2.5 py-1 rounded-lg transition-colors ${activeChartRange === 'bulan' ? 'bg-[#EC4899] text-white shadow-2xs' : 'text-slate-600 hover:text-[#151719]'}`}
                >
                  Bulan Ini
                </button>
              </div>
            </div>
          </div>
          <div className="w-full h-56">
            <ResponsiveContainer width="100%" height={224} minWidth={0}>
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="masukGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="keluarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EC4899" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#EC4899" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={16} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  width={54}
                  domain={[0, (dataMax) => (dataMax > 0 ? Math.ceil(dataMax * 1.15) : 100000)]}
                  tickFormatter={formatYAxis}
                />
                <Tooltip
                  formatter={(v, name) => [formatRupiah(v), name]}
                  labelFormatter={(label) => `Tanggal ${label}`}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                <Area
                  type="monotone"
                  dataKey="masuk"
                  name="Pemasukan"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#masukGrad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="keluar"
                  name="Pengeluaran"
                  stroke="#EC4899"
                  strokeWidth={2}
                  fill="url(#keluarGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Konten Tab KAS / BURUAN SAE / BANK SAMPAH / DATA */}
      {selectedGroup !== 'all' && (
        <section className={`bg-white border-y sm:border ${theme.dominantSoftBorder} sm:rounded-2xl px-4 py-5 sm:px-6 space-y-4 shadow-2xs`}>
          <div className={`relative overflow-hidden ${theme.dominantSoftBg} border ${theme.dominantSoftBorder} rounded-2xl px-4 py-3`}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-repeat bg-left-top opacity-35 mix-blend-luminosity"
              style={{ backgroundImage: `url(${patternGinkgoHijau})`, backgroundSize: '260px auto' }}
            />
            <div className="relative z-10">
              <p className={`text-xs sm:text-sm font-extrabold ${theme.dominantText}`}>{theme.headline}</p>
              <p className="text-[11px] text-slate-600 font-medium">{theme.subline}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {visibleMenuItems.map((item) => {
              const ItemIcon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200/80 hover:border-[#EC4899] bg-white hover:bg-[#FDF2F8]/50 shadow-2xs transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${item.tone}`}
                    >
                      <ItemIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-[#151719] truncate">
                        {item.label}
                      </p>
                      <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${theme.btnPink}`}>
                        Buka Halaman ›
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#EC4899] shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      )}
      </div>
    </div>
  );
}
