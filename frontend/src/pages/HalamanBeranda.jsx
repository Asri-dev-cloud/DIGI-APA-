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
  ArrowLeftRight,
  PiggyBank,
  Search,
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
import AppShell from '../components/KerangkaAplikasi';
import { Card, CardHeader, Button, Badge, InfoTooltip, EmptyState } from '../components/ui/indeks';
import {
  ProfitIcon,
  DebtsIcon,
  TrendIcon,
  CompositionIcon,
  BillsIcon,
  TransactionsIcon,
  WalletsIcon,
  NewTxIcon,
} from '../components/IkonMenuUsaha';
import { api, formatIDR, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';
import { toast } from 'sonner';

const RANGE_OPTIONS = [
  { value: 'today', label: 'Hari Ini' },
  { value: 'this_month', label: 'Bulan Ini' },
  { value: 'this_quarter', label: 'Kuartal Ini' },
  { value: 'this_year', label: 'Tahun Ini' },
];

const DONUT_COLORS = ['#D21624', '#1664B0', '#10B981', '#3B82F6', '#8B5CF6', '#94A3B8'];

function formatCompactIDR(value) {
  const n = Number(value || 0);
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}jt`;
  if (Math.abs(n) >= 1_000) return `${Math.round(n / 1_000)}rb`;
  return String(n);
}

function Starburst({ className = 'w-5 h-5', color = '#D21624' }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <path
        d="M20 2L22.9 14.2L34.5 8.5L26.2 18.4L38 22L25.6 24.5L31.5 35.5L21 27.6L17.5 39L16.5 26.7L5 31.5L13.5 21.5L2 17L14.5 15.2L9.5 4.2L19 12.8L20 2Z"
        fill={color}
      />
    </svg>
  );
}

function WavyUnderline({ className = 'w-28 h-3', color = '#D21624' }) {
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
  const [activePanel, setActivePanel] = useState('trend');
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
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D7CEC0] bg-white px-3.5 py-1.5 shadow-sm">
            <Calendar className="w-3.5 h-3.5 text-[#D21624]" />
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              aria-label="Rentang waktu dashboard"
              className="text-xs font-semibold text-[#111111] bg-transparent focus:outline-none cursor-pointer"
            >
              {RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      }
      hero={
        !loading ? (
          <section className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-5 pb-1 space-y-3.5 sm:space-y-4">
            {/* 1. Top Profile Row */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#1664B0] to-[#114F8C] text-[#EFE8DE] font-extrabold text-base flex items-center justify-center shrink-0 shadow-sm ring-2 ring-white">
                {(user?.name || 'K').trim().charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#111111]/55 truncate">
                  Selamat Datang kembali
                </p>
                <p className="text-sm sm:text-base font-extrabold text-[#111111] truncate">
                  {user?.name || store?.name || 'KasUs UMKM'}
                </p>
              </div>
            </div>

            {/* 2. Search / Quick Jump Bar (Pill style with Black action chip like reference) */}
            <button
              type="button"
              onClick={() => navigate('/transactions')}
              className="group w-full flex items-center justify-between gap-3 rounded-full bg-white border border-[#111111]/[0.08] pl-5 pr-2 py-2 text-left text-xs sm:text-sm text-[#111111]/55 hover:border-[#1664B0]/50 shadow-[0_6px_22px_-8px_rgba(17,17,17,0.08)] hover:shadow-[0_10px_26px_-8px_rgba(22,100,176,0.16)] transition-all cursor-pointer"
            >
              <span className="flex items-center gap-3 min-w-0">
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#111111]/65 shrink-0" />
                <span className="truncate font-medium">Cari transaksi, dompet, atau catatan kasbon...</span>
              </span>
              <span className="inline-flex items-center justify-center rounded-full bg-[#111111] group-hover:bg-[#1664B0] text-white px-3.5 py-2 text-[11px] font-bold transition-colors shrink-0">
                Buka Kas
              </span>
            </button>

            {/* 3. Menu Usaha (Boxless 4x2 Icons) + Total Saldo Aktif Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Boxless Menu Usaha Button Collection (2nd on mobile, 1st on desktop) */}
              <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#111111]/80">
                    Menu Usaha
                  </span>
                  <span className="text-[11px] font-medium text-[#111111]/45">
                    Pilih untuk tampilkan di bawah
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-x-2 gap-y-3 sm:gap-x-3 sm:gap-y-4 flex-1 items-center">
                  {[
                    {
                      key: 'profit',
                      label: 'Laba / Rugi',
                      sub: formatCompactIDR(analytics.summary.netProfit),
                      icon: ProfitIcon,
                      ring: 'ring-emerald-500',
                    },
                    {
                      key: 'debts',
                      label: 'Kasbon',
                      sub: `${debts.filter((d) => d.status !== 'paid').length} aktif`,
                      icon: DebtsIcon,
                      ring: 'ring-rose-500',
                    },
                    {
                      key: 'trend',
                      label: 'Tren Kas',
                      sub: trendMode === 'monthly' ? '6 Bulan' : '30 Hari',
                      icon: TrendIcon,
                      ring: 'ring-blue-600',
                    },
                    {
                      key: 'composition',
                      label: 'Komposisi',
                      sub: `${analytics.expenseByCategory.length} kat.`,
                      icon: CompositionIcon,
                      ring: 'ring-violet-600',
                    },
                    {
                      key: 'bills',
                      label: 'Tagihan',
                      sub: `${bills.length} rutin`,
                      icon: BillsIcon,
                      ring: 'ring-amber-500',
                    },
                    {
                      key: 'transactions',
                      label: 'Transaksi',
                      sub: `${recentTx.length} terbaru`,
                      icon: TransactionsIcon,
                      ring: 'ring-cyan-600',
                    },
                    {
                      key: 'wallets',
                      label: 'Dompet',
                      sub: `${walletsData.wallets.length} akun`,
                      icon: WalletsIcon,
                      ring: 'ring-blue-700',
                    },
                    {
                      key: 'new_tx',
                      label: 'Catat Kas',
                      sub: 'Tambah',
                      icon: NewTxIcon,
                      ring: 'ring-red-600',
                      to: '/transactions?action=new',
                    },
                  ].map((svc) => {
                    const isSelected = activePanel === svc.key;
                    return (
                      <button
                        key={svc.key}
                        type="button"
                        onClick={() => {
                          if (svc.to) {
                            navigate(svc.to);
                          } else {
                            setActivePanel((prev) => (prev === svc.key ? null : svc.key));
                          }
                        }}
                        className="group flex flex-col items-center justify-center gap-1.5 py-1.5 px-1 bg-transparent border-0 cursor-pointer focus:outline-none"
                      >
                        <div
                          className={`rounded-full transition-all duration-200 flex items-center justify-center ${
                            isSelected
                              ? `scale-110 ring-2 ${svc.ring} ring-offset-2 ring-offset-[#F4EFE6] shadow-[0_10px_20px_-6px_rgba(17,17,17,0.28)]`
                              : 'drop-shadow-[0_6px_12px_rgba(17,17,17,0.12)] group-hover:scale-110 group-hover:-translate-y-0.5 group-active:scale-95'
                          }`}
                        >
                          <svc.icon className="w-12 h-12 sm:w-[54px] sm:h-[54px]" />
                        </div>
                        <span
                          className={`text-[11.5px] font-bold truncate max-w-full leading-tight transition-colors ${
                            isSelected ? 'text-[#111111]' : 'text-[#111111]/85 group-hover:text-[#111111]'
                          }`}
                        >
                          {svc.label}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full truncate max-w-full tabular-nums transition-colors ${
                            isSelected
                              ? 'bg-[#111111] text-white shadow-sm'
                              : 'text-[#111111]/55'
                          }`}
                        >
                          {svc.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Total Saldo Aktif Card (1st on mobile, 2nd on desktop) */}
              <div className="order-1 lg:order-2 lg:col-span-6 relative rounded-[26px] bg-white text-[#111111] border border-[#111111]/[0.08] p-5 sm:p-6 shadow-[0_18px_40px_-14px_rgba(22,100,176,0.22)] overflow-hidden flex flex-col justify-between">
                {/* Original Concentric Blue & Linen Disc Pattern */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 360 260"
                  preserveAspectRatio="xMidYMid slice"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <rect width="360" height="260" fill="#0F4B85" />
                  <defs>
                    <g id="blueSpiralDisc">
                      <circle cx="0" cy="0" r="64" fill="#EFE8DE" stroke="#1664B0" strokeWidth="10" />
                      <circle cx="0" cy="0" r="46" fill="none" stroke="#1664B0" strokeWidth="10" />
                      <circle cx="0" cy="0" r="28" fill="none" stroke="#1664B0" strokeWidth="10" />
                      <circle cx="0" cy="0" r="10" fill="#1664B0" />
                    </g>
                  </defs>
                  <use href="#blueSpiralDisc" x="30" y="25" />
                  <use href="#blueSpiralDisc" x="155" y="15" />
                  <use href="#blueSpiralDisc" x="285" y="30" />
                  <use href="#blueSpiralDisc" x="95" y="115" />
                  <use href="#blueSpiralDisc" x="225" y="105" />
                  <use href="#blueSpiralDisc" x="340" y="125" />
                  <use href="#blueSpiralDisc" x="25" y="210" />
                  <use href="#blueSpiralDisc" x="165" y="205" />
                  <use href="#blueSpiralDisc" x="295" y="215" />
                </svg>
                {/* White Gradient Overlay (keeps top pattern clear, bottom crisp white for text legibility) */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/45 via-white/85 to-white" />

                <div className="relative z-10 flex flex-col justify-between gap-4 h-full">
                  {/* Top: Total Saldo Aktif + Nominal */}
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#111111]/75">
                        Total Saldo Aktif
                      </span>
                      <span className="rounded-full bg-[#111111] px-3 py-0.5 text-[10px] font-bold text-white shadow-sm">
                        {walletsData.wallets.length} Dompet
                      </span>
                    </div>
                    <p className="text-3xl sm:text-[34px] font-extrabold text-[#111111] tabular-nums tracking-[-0.03em] mt-1.5">
                      {formatIDR(walletsData.totalBalance)}
                    </p>
                  </div>

                  {/* Middle: 3 Action Pill Buttons (Catat | Dompet | Laporan) */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <Link
                      to="/transactions?action=new"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#111111] hover:bg-[#D21624] text-white py-2.5 px-2 text-xs font-bold shadow-sm transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Catat</span>
                    </Link>
                    <Link
                      to="/wallets"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white hover:bg-[#EFE8DE] text-[#111111] border border-[#111111]/10 py-2.5 px-2 text-xs font-bold shadow-sm transition-colors"
                    >
                      <Wallet className="w-3.5 h-3.5 text-[#1664B0]" />
                      <span>Dompet</span>
                    </Link>
                    <Link
                      to="/reports"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white hover:bg-[#EFE8DE] text-[#111111] border border-[#111111]/10 py-2.5 px-2 text-xs font-bold shadow-sm transition-colors"
                    >
                      <FileBarChart2 className="w-3.5 h-3.5 text-[#111111]" />
                      <span>Laporan</span>
                    </Link>
                  </div>

                  {/* Bottom: Pemasukan | Pengeluaran Split with Subtle Dashed Divider */}
                  <div className="pt-3 border-t border-dashed border-[#111111]/15 grid grid-cols-2 divide-x divide-[#111111]/12">
                    <div className="pr-3">
                      <span className="text-[11px] font-semibold text-[#111111]/55 block">Pemasukan</span>
                      <span className="text-sm sm:text-base font-extrabold text-[#1664B0] tabular-nums mt-0.5 block truncate">
                        {formatIDR(analytics.summary.totalIncome)}
                      </span>
                    </div>
                    <div className="pl-3">
                      <span className="text-[11px] font-semibold text-[#111111]/55 block">Pengeluaran</span>
                      <span className="text-sm sm:text-base font-extrabold text-[#D21624] tabular-nums mt-0.5 block truncate">
                        {formatIDR(analytics.summary.totalExpense)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : null
      }
    >
      {loading ? (
        <Card className="py-16 flex items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#D21624]" />
          <span className="text-sm font-medium text-slate-600">
            Menyiapkan ringkasan keuangan toko...
          </span>
        </Card>
      ) : (
        <>
          {/* Interactive Onboarding Checklist */}
          {showOnboarding && (
            <Card className="border-[#D7CEC0] bg-white">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1664B0] text-[#EFE8DE] px-2.5 py-0.5 text-[11px] font-bold">
                      Panduan Memulai
                    </span>
                    <span className="text-xs font-semibold text-slate-500 tabular-nums">
                      {ob.completedCount}/{ob.totalSteps} Selesai
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#111111]">
                    Langkah Memulai di KasUs{' '}
                    <span className="font-serifItalic italic font-normal text-[#D21624] text-lg">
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
                <div className="w-full h-2 rounded-full bg-[#E4DACB] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#D21624] transition-all duration-500"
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
                      : 'bg-[#EFE8DE] border-[#D7CEC0] hover:border-[#1664B0]'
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
                          className={`text-xs font-semibold ${step.done ? 'text-emerald-900 line-through' : 'text-[#111111]'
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
                        className="inline-flex items-center justify-between text-xs font-bold text-[#EFE8DE] bg-[#1664B0] hover:bg-[#114F8C] px-3 py-1.5 rounded-lg transition-colors"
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

          {/* Selected Quick-Access Detail Panel */}
          {activePanel === 'profit' && (
            <div className="rounded-2xl bg-[#D21624] text-white p-5 shadow-sm transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-white/90">
                    Laba / Rugi ({analytics.periodLabel})
                  </span>
                  <InfoTooltip
                    title="Apa itu Laba Rugi?"
                    text="Laba Rugi adalah selisih antara Pemasukan usaha dikurangi Pengeluaran usaha. Jika positif artinya usaha untung."
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                  aria-label="Tutup panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-3xl font-extrabold text-white tabular-nums mt-2">
                {formatIDR(analytics.summary.netProfit)}
              </p>
              <p className="text-xs text-white/85 mt-1.5">
                {analytics.summary.netProfit >= 0
                  ? 'Usaha mencetak laba bersih pada periode ini'
                  : 'Pengeluaran melebihi pemasukan pada periode ini'}
              </p>
            </div>
          )}

          {activePanel === 'debts' && (
            <Card className="bg-[#E4EEF8] border-[#1664B0]/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#1664B0]">Kasbon Berjalan</span>
                  <InfoTooltip
                    title="Piutang vs Hutang"
                    text="Piutang adalah uang pelanggan yang masih belum dibayar ke toko Anda. Hutang adalah tagihan toko Anda ke supplier yang belum lunas."
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to="/debts"
                    className="text-xs font-bold text-[#1664B0] hover:underline"
                  >
                    Kelola Kasbon
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActivePanel(null)}
                    className="p-1 rounded-lg bg-white/70 hover:bg-white text-[#111111] cursor-pointer"
                    aria-label="Tutup panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-white border border-[#D7CEC0] p-3.5">
                  <span className="text-[11px] font-medium text-[#111111]/60 block">Piutang Pelanggan</span>
                  <p className="text-lg font-extrabold text-[#1664B0] tabular-nums mt-0.5">
                    {formatIDR(totalReceivable)}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-[#D7CEC0] p-3.5">
                  <span className="text-[11px] font-medium text-[#111111]/60 block">Hutang ke Supplier</span>
                  <p className="text-lg font-extrabold text-[#D21624] tabular-nums mt-0.5">
                    {formatIDR(totalPayable)}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Cash Flow Trend Chart (shown when 'trend' selected) */}
          {activePanel === 'trend' && (
            <Card className="flex flex-col">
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
                    <div className="inline-flex rounded-lg bg-[#E4DACB] p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setTrendMode('monthly')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${trendMode === 'monthly'
                          ? 'bg-white text-[#111111] shadow-sm'
                          : 'text-[#6B665D] hover:text-[#111111]'
                          }`}
                      >
                        6 Bulan
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrendMode('daily')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${trendMode === 'daily'
                          ? 'bg-white text-[#111111] shadow-sm'
                          : 'text-[#6B665D] hover:text-[#111111]'
                          }`}
                      >
                        30 Hari
                      </button>
                    </div>

                    <div className="inline-flex rounded-lg bg-[#E4DACB] p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setChartStyle('area')}
                        className={`px-2 py-1 rounded-md cursor-pointer ${chartStyle === 'area'
                          ? 'bg-[#111111] text-[#1664B0] shadow-sm'
                          : 'text-[#6B665D]'
                          }`}
                      >
                        Area
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartStyle('bar')}
                        className={`px-2 py-1 rounded-md cursor-pointer ${chartStyle === 'bar'
                          ? 'bg-[#111111] text-[#1664B0] shadow-sm'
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
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D21624]" />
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
                                <stop offset="5%" stopColor="#D21624" stopOpacity={0.18} />
                                <stop offset="95%" stopColor="#D21624" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#D7CEC0" vertical={false} />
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
                                border: '1px solid #D7CEC0',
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
                              stroke="#D21624"
                              strokeWidth={2.2}
                              fill="url(#expenseGrad)"
                            />
                          </AreaChart>
                        ) : (
                          <BarChart
                            data={activeTrendData}
                            margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#D7CEC0" vertical={false} />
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
                                border: '1px solid #D7CEC0',
                                fontSize: '12px',
                              }}
                            />
                            <Bar dataKey="income" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={26} />
                            <Bar dataKey="expense" fill="#D21624" radius={[5, 5, 0, 0]} maxBarSize={26} />
                          </BarChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </div>
            </Card>
          )}

          {/* Expense Composition Donut Chart (shown when 'composition' selected) */}
          {activePanel === 'composition' && (
            <Card className="flex flex-col">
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
                              border: '1px solid #D7CEC0',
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
          )}

          {/* Recurring Bills Reminder (shown when 'bills' selected) */}
          {activePanel === 'bills' && (
            <Card>
              <CardHeader
                title="Pengingat Tagihan Rutin"
                subtitle="Tagihan bulanan seperti listrik, air, atau sewa."
                action={
                  <div className="flex items-center gap-2">
                    <Link
                      to="/planning"
                      className="text-xs font-semibold text-[#D21624] hover:underline"
                    >
                      Kelola
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActivePanel(null)}
                      className="p-1 rounded-lg hover:bg-[#EFE8DE] text-[#111111]/60 cursor-pointer"
                      aria-label="Tutup panel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                }
              />

              <div className="mt-4">
                {!bills.length ? (
                  <div className="rounded-xl bg-[#EFE8DE] border border-dashed border-[#D7CEC0] p-4 text-center">
                    <BellRing className="w-5 h-5 text-[#D21624] mx-auto mb-1.5" />
                    <p className="text-xs text-slate-500">
                      Belum ada tagihan rutin aktif.{' '}
                      <Link to="/planning" className="text-[#D21624] font-semibold hover:underline">
                        Tambahkan sekarang
                      </Link>
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {bills.slice(0, 4).map((bill) => (
                      <div
                        key={bill.id}
                        className="rounded-xl bg-[#EFE8DE] border border-[#D7CEC0] px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111111] truncate">
                            {bill.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Jatuh tempo tgl {bill.due_day} tiap bulan
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-semibold text-[#111111] tabular-nums">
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
          )}

          {/* Recent Transactions (shown when 'transactions' selected) */}
          {activePanel === 'transactions' && (
            <Card padding="p-0">
              <div className="p-5 pb-3 flex items-center justify-between border-b border-[#EFE8DE]">
                <div>
                  <h2 className="text-base font-semibold text-[#111111]">Transaksi Terakhir</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    6 aktivitas kas masuk, keluar, dan transfer terbaru.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to="/transactions"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#D21624] hover:underline"
                  >
                    Lihat Semua <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActivePanel(null)}
                    className="p-1 rounded-lg hover:bg-[#EFE8DE] text-[#111111]/60 cursor-pointer"
                    aria-label="Tutup panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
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
                <div className="divide-y divide-[#E4DACB]">
                  {recentTx.map((tx) => (
                    <div
                      key={tx.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#EFE8DE] transition-colors"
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
                          <p className="font-semibold text-sm text-[#111111] truncate">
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
          )}

          {/* Wallets Balance (shown when 'wallets' selected) */}
          {activePanel === 'wallets' && (
            <Card>
              <CardHeader
                title="Saldo Per Dompet"
                subtitle="Klik dompet untuk melihat buku kas & mutasi."
                action={
                  <div className="flex items-center gap-2">
                    <Link
                      to="/wallets"
                      className="text-xs font-semibold text-[#D21624] hover:underline"
                    >
                      Kelola
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActivePanel(null)}
                      className="p-1 rounded-lg hover:bg-[#EFE8DE] text-[#111111]/60 cursor-pointer"
                      aria-label="Tutup panel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                }
              />
              <div className="mt-3 divide-y divide-[#E4DACB]">
                {walletsData.wallets.map((w) => (
                  <Link
                    key={w.id}
                    to={`/wallets/${w.id}`}
                    className="flex items-center justify-between py-2.5 hover:bg-[#EFE8DE] px-2 -mx-2 rounded-lg transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-[#111111] truncate">
                        {w.name}
                      </span>
                      <Badge tone="slate">{w.type}</Badge>
                    </div>
                    <span className="text-xs font-bold text-[#111111] tabular-nums">
                      {formatIDR(w.balance)}
                    </span>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </AppShell>
  );
}
