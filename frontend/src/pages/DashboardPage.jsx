import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  BellRing,
  ArrowUpRight,
  Plus,
  HandCoins,
  FileBarChart2,
  Loader2,
  CheckCircle2,
  Circle,
  X,
  ArrowRight,
  Calendar,
  PieChart as PieChartIcon,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import AppShell from '../components/AppShell';
import { Card, CardHeader, Button, Badge, InfoTooltip, EmptyState } from '../components/ui';
import { api, formatIDR, getApiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import kotak1Img from '../assets/kotak-1.jpg';

const RANGE_OPTIONS = [
  { value: 'today', label: 'Hari Ini' },
  { value: 'this_month', label: 'Bulan Ini' },
  { value: 'this_quarter', label: 'Kuartal Ini' },
  { value: 'this_year', label: 'Tahun Ini' },
];

const DONUT_COLORS = ['#E04F25', '#F2B705', '#10B981', '#3B82F6', '#8B5CF6', '#94A3B8'];

function formatCompactIDR(value) {
  const n = Number(value || 0);
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}jt`;
  if (Math.abs(n) >= 1_000) return `${Math.round(n / 1_000)}rb`;
  return String(n);
}

function Starburst({ className = 'w-5 h-5', color = '#E04F25' }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <path
        d="M20 2L22.9 14.2L34.5 8.5L26.2 18.4L38 22L25.6 24.5L31.5 35.5L21 27.6L17.5 39L16.5 26.7L5 31.5L13.5 21.5L2 17L14.5 15.2L9.5 4.2L19 12.8L20 2Z"
        fill={color}
      />
    </svg>
  );
}

function WavyUnderline({ className = 'w-28 h-3', color = '#E04F25' }) {
  return (
    <svg viewBox="0 0 140 16" className={className} fill="none" aria-hidden="true">
      <path
        d="M2 10C18 3 32 14 48 8C64 2 78 14 94 8C110 2 124 12 138 6"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function DashboardPage() {
  const { store, user } = useAuth();
  const navigate = useNavigate();

  const [range, setRange] = useState('this_month');
  const [trendMode, setTrendMode] = useState('monthly');
  const [chartStyle, setChartStyle] = useState('area');
  const [loading, setLoading] = useState(true);
  const [seedingDemo, setSeedingDemo] = useState(false);

  const [walletsData, setWalletsData] = useState({ wallets: [], totalBalance: 0 });
  const [analytics, setAnalytics] = useState({
    periodLabel: 'Bulan Ini',
    summary: { totalIncome: 0, totalExpense: 0, netProfit: 0, totalTransfer: 0 },
    monthlyTrend: [],
    dailyTrend: [],
    expenseByCategory: [],
    onboarding: {
      hasProfile: false,
      hasWallets: false,
      hasTransactions: false,
      hasPlanning: false,
      completedCount: 0,
      totalSteps: 4,
    },
  });
  const [bills, setBills] = useState([]);
  const [debts, setDebts] = useState([]);
  const [recentTx, setRecentTx] = useState([]);

  const dismissKey = `kasus_onboarding_dismissed_${store?.id || 'default'}`;
  const [onboardingDismissed, setOnboardingDismissed] = useState(
    () => localStorage.getItem(dismissKey) === '1'
  );

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [wRes, aRes, bRes, dRes, tRes] = await Promise.all([
        api.get('/wallets'),
        api.get(`/reports/dashboard-analytics?range=${range}`),
        api.get('/planning/bills'),
        api.get('/debts'),
        api.get('/transactions'),
      ]);

      setWalletsData({
        wallets: wRes.data.wallets || [],
        totalBalance: wRes.data.totalBalance || 0,
      });
      if (aRes.data?.success) {
        setAnalytics({
          periodLabel: aRes.data.periodLabel || 'Bulan Ini',
          summary: aRes.data.summary || { totalIncome: 0, totalExpense: 0, netProfit: 0 },
          monthlyTrend: aRes.data.monthlyTrend || [],
          dailyTrend: aRes.data.dailyTrend || [],
          expenseByCategory: aRes.data.expenseByCategory || [],
          onboarding: aRes.data.onboarding || {
            hasProfile: false,
            hasWallets: false,
            hasTransactions: false,
            hasPlanning: false,
            completedCount: 0,
            totalSteps: 4,
          },
        });
      }
      setBills((bRes.data.bills || []).filter((b) => b.is_active));
      setDebts((dRes.data.debts || []).filter((d) => d.status !== 'paid'));
      setRecentTx((tRes.data.transactions || []).slice(0, 6));
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat ringkasan dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSeedDemo = async () => {
    setSeedingDemo(true);
    try {
      const { data } = await api.post('/store/seed-demo');
      toast.success(data.message);
      await loadDashboard();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengisi data contoh.'));
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleDismissOnboarding = () => {
    localStorage.setItem(dismissKey, '1');
    setOnboardingDismissed(true);
  };

  const totalReceivable = debts
    .filter((d) => d.type === 'receivable')
    .reduce((acc, d) => acc + Number(d.remaining_amount || 0), 0);
  const totalPayable = debts
    .filter((d) => d.type === 'payable')
    .reduce((acc, d) => acc + Number(d.remaining_amount || 0), 0);

  const ob = analytics.onboarding;
  const onboardingSteps = [
    {
      key: 'profile',
      done: ob.hasProfile,
      title: 'Lengkapi Profil & Logo Toko',
      desc: 'Tampilkan nama, alamat, dan logo usaha di nota serta laporan resmi.',
      to: '/store-profile',
      cta: 'Atur Profil',
    },
    {
      key: 'wallets',
      done: ob.hasWallets,
      title: 'Buat Dompet / Rekening Kas',
      desc: 'Pisahkan uang tunai laci kasir, rekening bank (BCA/BRI), dan QRIS.',
      to: '/wallets',
      cta: 'Tambah Dompet',
    },
    {
      key: 'tx',
      done: ob.hasTransactions,
      title: 'Catat Transaksi Pertama',
      desc: 'Mulai catat penjualan harian atau belanja bahan baku toko Anda.',
      to: '/transactions?action=new',
      cta: 'Catat Transaksi',
    },
    {
      key: 'planning',
      done: ob.hasPlanning,
      title: 'Atur Batas Anggaran / Tagihan Rutin',
      desc: 'Kontrol pengeluaran bulanan dan aktifkan pengingat listrik atau sewa.',
      to: '/planning',
      cta: 'Atur Rencana',
    },
  ];

  const obProgressPct = Math.round((ob.completedCount / ob.totalSteps) * 100);
  const showOnboarding = !(onboardingDismissed && ob.completedCount === ob.totalSteps);

  const activeTrendData =
    trendMode === 'monthly' ? analytics.monthlyTrend : analytics.dailyTrend;
  const hasTrendActivity = activeTrendData.some((d) => d.income > 0 || d.expense > 0);

  return (
    <AppShell
      title={`Ringkasan Usaha — ${store?.name || 'KasUs'}`}
      subtitle={`Pantau arus kas, laba rugi, dan kesehatan keuangan periode ${analytics.periodLabel}.`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D1C4] bg-white px-3.5 py-1.5 shadow-sm">
            <Calendar className="w-3.5 h-3.5 text-[#E04F25]" />
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              aria-label="Rentang waktu dashboard"
              className="text-xs font-semibold text-[#151719] bg-transparent focus:outline-none cursor-pointer"
            >
              {RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <Link to="/reports">
            <Button variant="secondary" size="sm" icon={FileBarChart2} className="rounded-full">
              Laporan
            </Button>
          </Link>

          <Link
            to="/transactions?action=new"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B705] hover:bg-[#E0A800] text-[#151719] text-xs font-bold px-3.5 sm:px-4 py-2 shadow-sm transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Catat Kas</span>
          </Link>
        </div>
      }
      hero={
        !loading ? (
          <section className="bg-[#F3EAD8] relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-4 sm:pb-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center relative z-10">
                {/* Left Copy */}
                <div className="lg:col-span-7 space-y-3.5 sm:space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#E04F25]">
                      {store?.name || 'KasUs'} • {analytics.periodLabel.toUpperCase()}
                    </span>
                    <Starburst className="w-4 h-4 shrink-0" color="#F2B705" />
                  </div>

                  <div>
                    <h2 className="text-xl sm:text-3xl xl:text-4xl font-bold text-[#151719] leading-tight tracking-tight">
                      Halo, {user?.name || 'Pemilik'}! Kelola kas usaha{' '}
                      <span className="font-serifItalic italic font-normal text-[#E04F25] text-2xl sm:text-4xl xl:text-[42px]">
                        lebih terarah.
                      </span>
                    </h2>
                    <WavyUnderline className="w-28 sm:w-36 h-3 mt-1.5" color="#F2B705" />
                  </div>

                  <p className="text-xs sm:text-sm text-[#5C5952] max-w-xl leading-relaxed">
                    Pantau posisi uang kas, cek omzet vs biaya, dan tagih kasbon pelanggan secara
                    rapi dalam satu tampilan.
                  </p>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1">
                    <Link
                      to="/transactions?action=new"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#151719] hover:bg-black text-white text-xs font-bold px-4 sm:px-5 py-2.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#F2B705]" />
                      <span>Catat Kas Baru</span>
                    </Link>

                    <Link
                      to="/debts"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-[#F3EEE3] text-[#151719] border border-[#D8D1C4] text-xs font-bold px-4 py-2.5 transition-colors"
                    >
                      <HandCoins className="w-3.5 h-3.5 text-[#E04F25]" />
                      <span>Kelola Kasbon</span>
                    </Link>
                  </div>
                </div>

                {/* Right Tilted Marigold + Pattern Balance Showcase */}
                <div className="lg:col-span-5 relative flex justify-center lg:justify-end px-1.5 sm:px-0 pb-1 sm:pb-0">
                  <div className="relative w-full max-w-[360px]">
                    {/* Tilted Marigold Backdrop */}
                    <div className="absolute -inset-1.5 sm:-inset-2 bg-[#F2B705] rounded-2xl -rotate-1 sm:-rotate-2" />

                    <div className="relative z-10 rounded-2xl bg-[#151719] text-white p-4 sm:p-5 shadow-lg overflow-hidden">
                      <img
                        src={kotak1Img}
                        alt="Latar Total Saldo Kas"
                        className="absolute inset-0 w-full h-full object-cover object-center opacity-95"
                      />
                      <div className="absolute inset-0 bg-gradient-to-br from-[#151719]/55 via-[#151719]/35 to-[#151719]/45" />
                      <div className="relative z-10 space-y-3.5 sm:space-y-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#F2B705]">
                            Total Saldo Kas Aktif
                          </span>
                          <div className="w-8 h-8 rounded-lg bg-[#F2B705] text-[#151719] flex items-center justify-center shrink-0">
                            <Wallet className="w-4 h-4" />
                          </div>
                        </div>

                        <div>
                          <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight">
                            {formatIDR(walletsData.totalBalance)}
                          </p>
                          <p className="text-[11px] text-slate-200 mt-1">
                            Tersebar di{' '}
                            <strong className="text-[#F2B705]">{walletsData.wallets.length}</strong>{' '}
                            dompet kas
                          </p>
                        </div>

                        <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-xs">
                          <span className="text-slate-200">Laba Bersih ({analytics.periodLabel})</span>
                          <span
                            className={`font-bold tabular-nums shrink-0 ${analytics.summary.netProfit >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                              }`}
                          >
                            {formatIDR(analytics.summary.netProfit)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Wave Divider */}
            <div className="w-full overflow-hidden leading-none pointer-events-none select-none">
              <svg
                viewBox="0 0 1440 64"
                preserveAspectRatio="none"
                className="w-full h-8 sm:h-12 block"
                aria-hidden="true"
              >
                <path
                  d="M0,24 C240,60 480,0 720,28 C960,56 1200,8 1440,32 L1440,64 L0,64 Z"
                  fill="#F7F4EC"
                />
                <path
                  d="M0,24 C240,60 480,0 720,28 C960,56 1200,8 1440,32"
                  fill="none"
                  stroke="#DFD4BE"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>
          </section>
        ) : null
      }
    >
      {loading ? (
        <Card className="py-16 flex items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#E04F25]" />
          <span className="text-sm font-medium text-slate-600">
            Menyiapkan ringkasan keuangan toko...
          </span>
        </Card>
      ) : (
        <>
          {/* Interactive Onboarding Checklist */}
          {showOnboarding && (
            <Card className="border-[#E6E0D4] bg-white">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B705] text-[#151719] px-2.5 py-0.5 text-[11px] font-bold">
                      Panduan Memulai
                    </span>
                    <span className="text-xs font-semibold text-slate-500 tabular-nums">
                      {ob.completedCount}/{ob.totalSteps} Selesai
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#151719]">
                    Langkah Memulai di KasUs{' '}
                    <span className="font-serifItalic italic font-normal text-[#E04F25] text-lg">
                      ({ob.completedCount}/{ob.totalSteps} Selesai)
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Ikuti 4 langkah singkat ini agar pembukuan usaha Anda langsung tertata rapi.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!ob.hasTransactions && (
                    <Button
                      variant="soft"
                      size="xs"
                      icon={Plus}
                      loading={seedingDemo}
                      onClick={handleSeedDemo}
                    >
                      Muat Data Sampel
                    </Button>
                  )}
                  {ob.completedCount === ob.totalSteps && (
                    <button
                      type="button"
                      onClick={handleDismissOnboarding}
                      title="Tutup panduan"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 mb-5">
                <div className="w-full h-2 rounded-full bg-[#F3EEE3] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#E04F25] transition-all duration-500"
                    style={{ width: `${obProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {onboardingSteps.map((step, idx) => (
                  <div
                    key={step.key}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${step.done
                      ? 'bg-emerald-50/50 border-emerald-200/80'
                      : 'bg-[#FBF8F1] border-[#E6E0D4] hover:border-[#F2B705]'
                      }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {step.done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#C6BFAF] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`text-xs font-semibold ${step.done ? 'text-emerald-900 line-through' : 'text-[#151719]'
                            }`}
                        >
                          0{idx + 1}. {step.title}
                        </p>
                        <p className="text-[11px] text-[#6B665D] mt-1 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>

                    {!step.done ? (
                      <Link
                        to={step.to}
                        className="inline-flex items-center justify-between text-xs font-bold text-[#151719] bg-[#F2B705] hover:bg-[#E0A800] px-3 py-1.5 rounded-lg transition-colors"
                      >
                        <span>{step.cta}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-700 px-1">
                        Selesai
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 4 SIGNATURE KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Card hover>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-medium text-slate-500">
                    Pemasukan ({analytics.periodLabel})
                  </span>
                  <InfoTooltip
                    title="Pemasukan Usaha"
                    text="Total uang masuk dari penjualan dan pendapatan lain. Transfer antar dompet sendiri tidak dihitung sebagai pemasukan."
                  />
                </div>
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-emerald-600 tabular-nums mt-2.5">
                {formatIDR(analytics.summary.totalIncome)}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">Di luar transfer antar dompet</p>
            </Card>

            <Card hover>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-medium text-slate-500">
                    Pengeluaran ({analytics.periodLabel})
                  </span>
                  <InfoTooltip
                    title="Pengeluaran Usaha"
                    text="Total biaya bahan baku, operasional, gaji, sewa, dan pengeluaran toko lainnya."
                  />
                </div>
                <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <TrendingDown className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-rose-600 tabular-nums mt-2.5">
                {formatIDR(analytics.summary.totalExpense)}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">Total biaya operasional</p>
            </Card>

            {/* Terracotta Signature Card for Net Profit */}
            <div className="rounded-xl bg-[#E04F25] text-white p-5 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-medium text-white/85">
                    Laba / Rugi ({analytics.periodLabel})
                  </span>
                  <InfoTooltip
                    title="Apa itu Laba Rugi?"
                    text="Laba Rugi adalah selisih antara Pemasukan usaha dikurangi Pengeluaran usaha. Jika positif artinya usaha untung."
                  />
                </div>
                <div className="w-9 h-9 rounded-lg bg-white/15 text-[#F2B705] flex items-center justify-center">
                  <Starburst className="w-4 h-4" color="#F2B705" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white tabular-nums mt-2.5">
                {formatIDR(analytics.summary.netProfit)}
              </p>
              <p className="text-xs text-white/80 mt-1.5">
                {analytics.summary.netProfit >= 0 ? 'Usaha mencetak laba bersih' : 'Pengeluaran melebihi pemasukan'}
              </p>
            </div>

            <Card className="bg-[#FFFBEB] border-[#F2B705]/60" hover>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-semibold text-[#785B00]">Kasbon Berjalan</span>
                  <InfoTooltip
                    title="Piutang vs Hutang"
                    text="Piutang adalah uang pelanggan yang masih belum dibayar ke toko Anda. Hutang adalah tagihan toko Anda ke supplier yang belum lunas."
                  />
                </div>
                <div className="w-9 h-9 rounded-lg bg-[#F2B705] text-[#151719] flex items-center justify-center">
                  <HandCoins className="w-4 h-4" />
                </div>
              </div>
              <p className="text-lg font-bold text-[#151719] tabular-nums mt-2.5">
                Piutang: {formatIDR(totalReceivable)}
              </p>
              <p className="text-xs font-semibold text-[#E04F25] tabular-nums mt-1.5">
                Hutang ke supplier: {formatIDR(totalPayable)}
              </p>
            </Card>
          </div>

          {/* Visual Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Cash Flow Trend Chart (8 cols) */}
            <Card className="lg:col-span-8 flex flex-col">
              <CardHeader
                title="Grafik Tren Arus Kas"
                subtitle="Perbandingan uang masuk vs uang keluar usaha Anda."
                tooltip={
                  <InfoTooltip
                    title="Tren Arus Kas"
                    text="Grafik hijau menunjukkan pemasukan, grafik merah menunjukkan pengeluaran. Idealnya garis hijau selalu di atas garis merah."
                  />
                }
                action={
                  <div className="flex items-center gap-1.5">
                    <div className="inline-flex rounded-lg bg-[#F3EEE3] p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setTrendMode('monthly')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${trendMode === 'monthly'
                          ? 'bg-white text-[#151719] shadow-sm'
                          : 'text-[#6B665D] hover:text-[#151719]'
                          }`}
                      >
                        6 Bulan
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrendMode('daily')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${trendMode === 'daily'
                          ? 'bg-white text-[#151719] shadow-sm'
                          : 'text-[#6B665D] hover:text-[#151719]'
                          }`}
                      >
                        30 Hari
                      </button>
                    </div>

                    <div className="inline-flex rounded-lg bg-[#F3EEE3] p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setChartStyle('area')}
                        className={`px-2 py-1 rounded-md cursor-pointer ${chartStyle === 'area'
                          ? 'bg-[#151719] text-[#F2B705] shadow-sm'
                          : 'text-[#6B665D]'
                          }`}
                      >
                        Area
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartStyle('bar')}
                        className={`px-2 py-1 rounded-md cursor-pointer ${chartStyle === 'bar'
                          ? 'bg-[#151719] text-[#F2B705] shadow-sm'
                          : 'text-[#6B665D]'
                          }`}
                      >
                        Bar
                      </button>
                    </div>
                  </div>
                }
              />

              <div className="flex-1 mt-5 min-h-[270px]">
                {!hasTrendActivity ? (
                  <EmptyState
                    icon={BarChart3}
                    title="Belum ada pergerakan arus kas"
                    description="Catat transaksi pertama atau isi data contoh untuk melihat grafik tren pemasukan dan pengeluaran."
                    actionLabel="Catat Transaksi"
                    actionIcon={Plus}
                    onAction={() => navigate('/transactions?action=new')}
                    onSeedDemo={handleSeedDemo}
                    seedingDemo={seedingDemo}
                  />
                ) : (
                  <>
                    <div className="flex items-center gap-5 text-xs font-medium text-slate-600 mb-3">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        Pemasukan
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#E04F25]" />
                        Pengeluaran
                      </span>
                    </div>
                    <div className="h-[245px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        {chartStyle === 'area' ? (
                          <AreaChart
                            data={activeTrendData}
                            margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                                <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#E04F25" stopOpacity={0.18} />
                                <stop offset="95%" stopColor="#E04F25" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E6E0D4" vertical={false} />
                            <XAxis
                              dataKey="label"
                              tick={{ fontSize: 11, fill: '#6B665D' }}
                              axisLine={false}
                              tickLine={false}
                              minTickGap={18}
                            />
                            <YAxis
                              tickFormatter={formatCompactIDR}
                              tick={{ fontSize: 11, fill: '#6B665D' }}
                              axisLine={false}
                              tickLine={false}
                              width={48}
                            />
                            <RechartsTooltip
                              formatter={(value, name) => [
                                formatIDR(value),
                                name === 'income' ? 'Pemasukan' : 'Pengeluaran',
                              ]}
                              contentStyle={{
                                borderRadius: '10px',
                                border: '1px solid #E6E0D4',
                                boxShadow: '0 4px 12px rgba(21, 23, 25, 0.08)',
                                fontSize: '12px',
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="income"
                              stroke="#10B981"
                              strokeWidth={2.2}
                              fill="url(#incomeGrad)"
                            />
                            <Area
                              type="monotone"
                              dataKey="expense"
                              stroke="#E04F25"
                              strokeWidth={2.2}
                              fill="url(#expenseGrad)"
                            />
                          </AreaChart>
                        ) : (
                          <BarChart
                            data={activeTrendData}
                            margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#E6E0D4" vertical={false} />
                            <XAxis
                              dataKey="label"
                              tick={{ fontSize: 11, fill: '#6B665D' }}
                              axisLine={false}
                              tickLine={false}
                              minTickGap={18}
                            />
                            <YAxis
                              tickFormatter={formatCompactIDR}
                              tick={{ fontSize: 11, fill: '#6B665D' }}
                              axisLine={false}
                              tickLine={false}
                              width={48}
                            />
                            <RechartsTooltip
                              formatter={(value, name) => [
                                formatIDR(value),
                                name === 'income' ? 'Pemasukan' : 'Pengeluaran',
                              ]}
                              contentStyle={{
                                borderRadius: '10px',
                                border: '1px solid #E6E0D4',
                                fontSize: '12px',
                              }}
                            />
                            <Bar dataKey="income" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={26} />
                            <Bar dataKey="expense" fill="#E04F25" radius={[5, 5, 0, 0]} maxBarSize={26} />
                          </BarChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </div>
            </Card>

            {/* Expense Composition Donut Chart (4 cols) */}
            <Card className="lg:col-span-4 flex flex-col">
              <CardHeader
                title="Komposisi Pengeluaran"
                subtitle={`Periode ${analytics.periodLabel}`}
              />

              <div className="flex-1 mt-4 flex flex-col justify-center">
                {!analytics.expenseByCategory.length ? (
                  <EmptyState
                    icon={PieChartIcon}
                    title="Belum ada pengeluaran"
                    description="Pengeluaran per kategori (bahan baku, operasional, gaji) akan muncul otomatis di sini."
                    className="py-8"
                  />
                ) : (
                  <>
                    <div className="h-[190px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analytics.expenseByCategory}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={52}
                            outerRadius={78}
                            paddingAngle={3}
                          >
                            {analytics.expenseByCategory.map((_, index) => (
                              <Cell
                                key={index}
                                fill={DONUT_COLORS[index % DONUT_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <RechartsTooltip
                            formatter={(val) => formatIDR(val)}
                            contentStyle={{
                              borderRadius: '10px',
                              border: '1px solid #E6E0D4',
                              fontSize: '12px',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-2 mt-2">
                      {analytics.expenseByCategory.map((cat, idx) => (
                        <div
                          key={cat.name}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                              }}
                            />
                            <span className="text-slate-700 font-medium truncate">{cat.name}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            <span className="text-slate-400">{cat.percentage}%</span>
                            <span className="font-semibold text-slate-900">
                              {formatIDR(cat.value)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </Card>
          </div>

          {/* Bottom Grid: Recent Transactions + Bills + Wallets */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Recent Transactions (7 cols) */}
            <Card className="lg:col-span-7" padding="p-0">
              <div className="p-5 pb-3 flex items-center justify-between border-b border-[#EFEAE0]">
                <div>
                  <h2 className="text-base font-semibold text-[#151719]">Transaksi Terakhir</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    6 aktivitas kas masuk, keluar, dan transfer terbaru.
                  </p>
                </div>
                <Link
                  to="/transactions"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#E04F25] hover:underline"
                >
                  Lihat Semua <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {!recentTx.length ? (
                <EmptyState
                  icon={ArrowUpRight}
                  title="Belum ada transaksi tercatat"
                  description="Setiap pemasukan penjualan dan biaya operasional yang Anda catat akan langsung tampil di daftar ini."
                  actionLabel="Catat Transaksi Pertama"
                  actionIcon={Plus}
                  onAction={() => navigate('/transactions?action=new')}
                />
              ) : (
                <div className="divide-y divide-[#F3EEE3]">
                  {recentTx.map((tx) => (
                    <div
                      key={tx.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FBF8F1] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge
                            tone={
                              tx.type === 'in'
                                ? 'emerald'
                                : tx.type === 'out'
                                  ? 'rose'
                                  : 'blue'
                            }
                          >
                            {tx.type === 'in' ? 'Masuk' : tx.type === 'out' ? 'Keluar' : 'Transfer'}
                          </Badge>
                          <p className="font-semibold text-sm text-[#151719] truncate">
                            {tx.description || tx.category_name || 'Transaksi Kas'}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {tx.transaction_date} • {tx.wallet_name}
                          {tx.to_wallet_name ? ` → ${tx.to_wallet_name}` : ''}
                          {tx.category_name ? ` • ${tx.category_name}` : ''}
                        </p>
                      </div>
                      <span
                        className={`font-semibold text-sm tabular-nums shrink-0 ${tx.type === 'in'
                          ? 'text-emerald-600'
                          : tx.type === 'out'
                            ? 'text-rose-600'
                            : 'text-blue-600'
                          }`}
                      >
                        {tx.type === 'in' ? '+' : tx.type === 'out' ? '-' : '⇄'}{' '}
                        {formatIDR(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Right Column: Recurring Bills & Wallets (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              <Card>
                <CardHeader
                  title="Pengingat Tagihan Rutin"
                  subtitle="Tagihan bulanan seperti listrik, air, atau sewa."
                  action={
                    <Link
                      to="/planning"
                      className="text-xs font-semibold text-[#E04F25] hover:underline"
                    >
                      Kelola
                    </Link>
                  }
                />

                <div className="mt-4">
                  {!bills.length ? (
                    <div className="rounded-xl bg-[#FBF8F1] border border-dashed border-[#D8D1C4] p-4 text-center">
                      <BellRing className="w-5 h-5 text-[#E04F25] mx-auto mb-1.5" />
                      <p className="text-xs text-slate-500">
                        Belum ada tagihan rutin aktif.{' '}
                        <Link to="/planning" className="text-[#E04F25] font-semibold hover:underline">
                          Tambahkan sekarang
                        </Link>
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {bills.slice(0, 4).map((bill) => (
                        <div
                          key={bill.id}
                          className="rounded-xl bg-[#FBF8F1] border border-[#E6E0D4] px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#151719] truncate">
                              {bill.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Jatuh tempo tgl {bill.due_day} tiap bulan
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-semibold text-[#151719] tabular-nums">
                              {formatIDR(bill.amount)}
                            </p>
                            <Badge
                              tone={
                                bill.urgency === 'soon'
                                  ? 'amber'
                                  : bill.urgency === 'passed'
                                    ? 'rose'
                                    : 'emerald'
                              }
                              className="mt-0.5"
                            >
                              {bill.urgency === 'soon'
                                ? `${bill.days_until_due} hari lagi`
                                : bill.urgency === 'passed'
                                  ? 'Sudah lewat'
                                  : 'Terjadwal'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Saldo Per Dompet"
                  subtitle="Klik dompet untuk melihat buku kas & mutasi."
                  action={
                    <Link
                      to="/wallets"
                      className="text-xs font-semibold text-[#E04F25] hover:underline"
                    >
                      Kelola
                    </Link>
                  }
                />
                <div className="mt-3 divide-y divide-[#F3EEE3]">
                  {walletsData.wallets.map((w) => (
                    <Link
                      key={w.id}
                      to={`/wallets/${w.id}`}
                      className="flex items-center justify-between py-2.5 hover:bg-[#FBF8F1] px-2 -mx-2 rounded-lg transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-semibold text-[#151719] truncate">
                          {w.name}
                        </span>
                        <Badge tone="slate">{w.type}</Badge>
                      </div>
                      <span className="text-xs font-bold text-[#151719] tabular-nums">
                        {formatIDR(w.balance)}
                      </span>
                    </Link>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
