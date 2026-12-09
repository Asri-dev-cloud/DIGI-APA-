import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  ArrowRight,
  ArrowLeftRight,
  Search,
  Calendar,
  PieChart as PieChartIcon,
  BarChart3,
  ChevronRight,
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
import { Card, CardHeader, Button, Badge, InfoTooltip, EmptyState, Drawer } from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';
import { toast } from 'sonner';

const RANGE_OPTIONS = [
  { value: 'today', label: 'Hari Ini' },
  { value: 'this_month', label: 'Bulan Ini' },
  { value: 'this_quarter', label: 'Kuartal Ini' },
  { value: 'this_year', label: 'Tahun Ini' },
];

const DONUT_COLORS = ['#F06418', '#18191D', '#3B82F6', '#10B981', '#F59E0B', '#64748B'];

function formatCompactIDR(value) {
  const n = Number(value || 0);
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}jt`;
  if (Math.abs(n) >= 1_000) return `${Math.round(n / 1_000)}rb`;
  return String(n);
}

export default function DashboardPage() {
  const { store, user } = useAuth();
  const navigate = useNavigate();

  const [range, setRange] = useState('this_month');
  const [trendMode, setTrendMode] = useState('monthly');
  const [chartStyle, setChartStyle] = useState('area');
  const [activeTab, setActiveTab] = useState('trend');
  const [activeDrawer, setActiveDrawer] = useState(null); // 'wallets' | 'debts' | 'bills' | 'onboarding' | null
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    setOnboardingDismissed(localStorage.getItem(dismissKey) === '1');
  }, [dismissKey]);

  const loadDashboard = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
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
        if (!silent) {
          toast.error(getApiErrorMessage(error, 'Gagal memuat ringkasan dashboard.'));
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [range]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const handleDataChanged = () => {
      loadDashboard({ silent: true });
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadDashboard({ silent: true });
      }
    };

    window.addEventListener(DATA_CHANGED_EVENT, handleDataChanged);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleDataChanged);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadDashboard]);

  const handleDismissOnboarding = () => {
    localStorage.setItem(dismissKey, '1');
    setOnboardingDismissed(true);
    setActiveDrawer(null);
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
  const showOnboardingBtn = !(onboardingDismissed && ob.completedCount === ob.totalSteps);

  const activeTrendData =
    trendMode === 'monthly' ? analytics.monthlyTrend : analytics.dailyTrend;
  const hasTrendActivity = activeTrendData.some((d) => d.income > 0 || d.expense > 0);
  const incomeVal = Number(analytics.summary.totalIncome || 0);
  const expenseVal = Number(analytics.summary.totalExpense || 0);
  const netPositive = Number(analytics.summary.netProfit || 0) >= 0;
  const flowTotal = incomeVal + expenseVal;
  const incomePct = flowTotal > 0 ? Math.round((incomeVal / flowTotal) * 100) : 0;

  const canvasTabs = [
    { key: 'trend', label: 'Arus Kas', icon: BarChart3 },
    { key: 'composition', label: 'Komposisi Biaya', icon: PieChartIcon },
    { key: 'transactions', label: 'Aktivitas Terbaru', icon: ArrowLeftRight, count: recentTx.length },
  ];

  return (
    <AppShell
      title={`Ringkasan Usaha — ${store?.name || 'KasUs'}`}
      subtitle={`Pantau kesehatan keuangan periode ${analytics.periodLabel}.`}
      actions={
        <div className="flex items-center justify-end gap-1.5 sm:gap-2 overflow-x-auto">
          {showOnboardingBtn && !loading && (
            <button
              type="button"
              onClick={() => setActiveDrawer('onboarding')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F06418]/25 bg-[#FFF2EA] hover:bg-[#FFE3D1] px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-[#D9540E] transition-colors cursor-pointer shrink-0"
            >
              <span>Panduan</span>
              <span className="rounded-full bg-white px-1.5 py-0.2 text-[10px] tabular-nums">
                {ob.completedCount}/{ob.totalSteps}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('/transactions')}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#18191D] transition-colors cursor-pointer shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#64748B]" />
            <span>Cari Kas</span>
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-2.5 sm:px-3 py-1.5 sm:py-2 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-[#F06418]" />
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              aria-label="Rentang waktu dashboard"
              className="text-[11px] sm:text-xs font-semibold text-[#18191D] bg-transparent focus:outline-none cursor-pointer"
            >
              {RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => navigate('/transactions?action=new')}
            className="hidden sm:inline-flex shrink-0"
          >
            Catat Kas
          </Button>
        </div>
      }
      hero={
        !loading ? (
          <section className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 pt-3.5 sm:pt-5 pb-1 space-y-4 sm:space-y-5">
            {/* Editorial Greeting */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2 min-w-0">
                <h2 className="text-base sm:text-xl font-bold text-[#18191D] tracking-tight truncate">
                  Halo,{' '}
                  <span className="font-serifItalic italic font-normal text-xl sm:text-2xl text-[#F06418]">
                    {user?.name || store?.name || 'Pemilik Usaha'}
                  </span>
                </h2>
                <span className="hidden sm:inline-block text-xs text-[#64748B]">
                  • Ringkasan real-time toko Anda
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/transactions')}
                aria-label="Cari kas"
                className="sm:hidden inline-flex items-center justify-center w-8 h-8 rounded-xl border border-[#E6DFCE] bg-white text-[#0F4C36] shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Asymmetric Hero Split: Lime Wallet (7 cols) + Open Metric List (5 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
              {/* Signature KasUs Lime Wallet Card */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28 }}
                className="lg:col-span-7 relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-7 shadow-[0_20px_44px_-16px_rgba(163,217,41,0.5)] overflow-hidden flex flex-col justify-between gap-4 sm:gap-6"
              >
                {/* Diagonal Basketweave Pattern */}
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full opacity-30"
                >
                  <defs>
                    <pattern
                      id="kasusBasketweave"
                      width="32"
                      height="32"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      {/* Top-left: 3 horizontal bars */}
                      <rect x="2" y="2" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                      <rect x="2" y="6.7" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                      <rect x="2" y="11.4" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                      {/* Top-right: 3 vertical bars */}
                      <rect x="18" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                      <rect x="22.7" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                      <rect x="27.4" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                      {/* Bottom-left: 3 vertical bars */}
                      <rect x="2" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                      <rect x="6.7" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                      <rect x="11.4" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                      {/* Bottom-right: 3 horizontal bars */}
                      <rect x="18" y="18" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                      <rect x="18" y="22.7" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                      <rect x="18" y="27.4" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#kasusBasketweave)" />
                </svg>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
                />

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F4C36]/70 block">
                      Total Saldo Aktif
                    </span>
                    <p className="text-[26px] sm:text-[40px] font-extrabold text-[#0F4C36] tabular-nums tracking-tight mt-1 leading-tight truncate">
                      {formatIDR(walletsData.totalBalance)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveDrawer('wallets')}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0F4C36]/10 hover:bg-[#0F4C36]/15 border border-[#0F4C36]/15 px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold text-[#0F4C36] transition-colors cursor-pointer shrink-0"
                  >
                    <Wallet className="w-3.5 h-3.5 text-[#0F4C36]" />
                    <span>{walletsData.wallets.length} Dompet</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#0F4C36]/70" />
                  </button>
                </div>

                {/* Live Cashflow Health Ratio Bar */}
                <div className="relative z-10 space-y-1.5 sm:space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] sm:text-[11px] font-semibold text-[#0F4C36]/80">
                    <span className="truncate">Rasio Arus Kas ({analytics.periodLabel})</span>
                    <span className="tabular-nums text-[#0F4C36] font-bold shrink-0">
                      {flowTotal > 0 ? `${incomePct}% Masuk • ${100 - incomePct}% Keluar` : 'Belum ada arus kas'}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/50 overflow-hidden flex">
                    {flowTotal > 0 && (
                      <>
                        <div
                          className="h-full bg-[#0F4C36] transition-all duration-500"
                          style={{ width: `${incomePct}%` }}
                        />
                        <div
                          className="h-full bg-white/85 transition-all duration-500"
                          style={{ width: `${100 - incomePct}%` }}
                        />
                      </>
                    )}
                  </div>
                </div>

                {/* Clean 4 Quick Action Buttons (No heavy boxes) */}
                <div className="relative z-10 grid grid-cols-4 gap-2 pt-3 border-t border-[#0F4C36]/15">
                  <Link
                    to="/transactions?action=new"
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl hover:bg-[#0F4C36]/10 py-2 px-1 text-[11px] font-bold text-[#0F4C36] transition-colors"
                  >
                    <span className="w-9 h-9 rounded-full bg-[#0F4C36] text-[#A3D929] flex items-center justify-center shadow-sm">
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                    </span>
                    <span>Catat</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('wallets')}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl hover:bg-[#0F4C36]/10 py-2 px-1 text-[11px] font-bold text-[#0F4C36] transition-colors cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-full bg-white/60 text-[#0F4C36] flex items-center justify-center">
                      <Wallet className="w-4 h-4" />
                    </span>
                    <span>Dompet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('debts')}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl hover:bg-[#0F4C36]/10 py-2 px-1 text-[11px] font-bold text-[#0F4C36] transition-colors cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-full bg-white/60 text-[#0F4C36] flex items-center justify-center">
                      <HandCoins className="w-4 h-4" />
                    </span>
                    <span>Kasbon</span>
                  </button>
                  <Link
                    to="/reports"
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl hover:bg-[#0F4C36]/10 py-2 px-1 text-[11px] font-bold text-[#0F4C36] transition-colors"
                  >
                    <span className="w-9 h-9 rounded-full bg-white/60 text-[#0F4C36] flex items-center justify-center">
                      <FileBarChart2 className="w-4 h-4" />
                    </span>
                    <span>Laporan</span>
                  </Link>
                </div>
              </motion.div>

              {/* Right Column: Open Borderless Metric List (No nested boxes!) */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: 0.05 }}
                className="lg:col-span-5 flex flex-col justify-between gap-4 px-1"
              >
                <div className="divide-y divide-[#E6DFCE]">
                  {/* Pemasukan */}
                  <div className="py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-emerald-100/80 text-emerald-700 flex items-center justify-center shrink-0">
                        <TrendingUp className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-[#1C1917] block">
                          Pemasukan
                        </span>
                        <span className="text-[11px] text-stone-500">
                          {analytics.periodLabel}
                        </span>
                      </div>
                    </div>
                    <span className="text-base sm:text-lg font-extrabold text-[#1C1917] tabular-nums">
                      {formatIDR(incomeVal)}
                    </span>
                  </div>

                  {/* Pengeluaran */}
                  <div className="py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-rose-100/80 text-[#D21624] flex items-center justify-center shrink-0">
                        <TrendingDown className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-[#1C1917] block">
                          Pengeluaran
                        </span>
                        <span className="text-[11px] text-stone-500">
                          {analytics.periodLabel}
                        </span>
                      </div>
                    </div>
                    <span className="text-base sm:text-lg font-extrabold text-[#D21624] tabular-nums">
                      {formatIDR(expenseVal)}
                    </span>
                  </div>

                  {/* Laba / Rugi Bersih */}
                  <div className="py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Badge tone={netPositive ? 'emerald' : 'rose'}>
                        {netPositive ? 'Surplus' : 'Defisit'}
                      </Badge>
                      <span className="text-xs font-semibold text-[#1C1917] truncate">
                        Laba / Rugi Bersih
                      </span>
                      <InfoTooltip
                        title="Laba / Rugi Bersih"
                        text="Selisih antara Pemasukan dikurangi Pengeluaran pada periode terpilih."
                      />
                    </div>
                    <span
                      className={`text-base sm:text-lg font-extrabold tabular-nums ${
                        netPositive ? 'text-[#1C1917]' : 'text-[#D21624]'
                      }`}
                    >
                      {formatIDR(analytics.summary.netProfit)}
                    </span>
                  </div>
                </div>

                {/* Simple Inline Quick-Peek Pill Buttons */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('debts')}
                    className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-full bg-white border border-[#E6DFCE] hover:border-[#F06418] px-3.5 sm:px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors cursor-pointer"
                  >
                    <HandCoins className="w-3.5 h-3.5 text-[#F06418]" />
                    <span>Kasbon ({debts.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveDrawer('bills')}
                    className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-full bg-white border border-[#E6DFCE] hover:border-[#F06418] px-3.5 sm:px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors cursor-pointer"
                  >
                    <BellRing className="w-3.5 h-3.5 text-[#F06418]" />
                    <span>Tagihan ({bills.length})</span>
                  </button>
                </div>
              </motion.div>
            </div>
          </section>
        ) : null
      }
    >
      {loading ? (
        <Card className="py-16 flex items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#F06418]" />
          <span className="text-sm font-medium text-[#64748B]">
            Menyiapkan ringkasan keuangan toko...
          </span>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Animated Pill Switcher (Clean, no extra outer box) */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden">
            <div className="inline-flex items-center gap-1">
              {canvasTabs.map((tab) => {
                const Icon = tab.icon;
                const isSelected = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full text-[11.5px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSelected ? 'text-[#0F4C36] font-bold' : 'text-stone-600 hover:text-[#0F4C36]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="dashboardCanvasTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#A3D929] shadow-sm"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#0F4C36]' : ''}`} />
                      <span>{tab.label}</span>
                      {typeof tab.count === 'number' && (
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                            isSelected
                              ? 'bg-white/15 text-white'
                              : 'bg-[#F1F5F9] text-[#18191D]'
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Focused Canvas Content with Smooth Transitions */}
          <AnimatePresence mode="wait">
            {activeTab === 'trend' && (
              <motion.div
                key="trend"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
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
                        <div className="inline-flex rounded-xl bg-[#F1F5F9] p-0.5 text-[11px] font-semibold">
                          <button
                            type="button"
                            onClick={() => setTrendMode('monthly')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                              trendMode === 'monthly'
                                ? 'bg-white text-[#18191D] shadow-xs'
                                : 'text-[#64748B] hover:text-[#18191D]'
                            }`}
                          >
                            6 Bulan
                          </button>
                          <button
                            type="button"
                            onClick={() => setTrendMode('daily')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                              trendMode === 'daily'
                                ? 'bg-white text-[#18191D] shadow-xs'
                                : 'text-[#64748B] hover:text-[#18191D]'
                            }`}
                          >
                            30 Hari
                          </button>
                        </div>

                        <div className="inline-flex rounded-xl bg-[#F1F5F9] p-0.5 text-[11px] font-semibold">
                          <button
                            type="button"
                            onClick={() => setChartStyle('area')}
                            className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                              chartStyle === 'area'
                                ? 'bg-[#18191D] text-white shadow-xs'
                                : 'text-[#64748B]'
                            }`}
                          >
                            Area
                          </button>
                          <button
                            type="button"
                            onClick={() => setChartStyle('bar')}
                            className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                              chartStyle === 'bar'
                                ? 'bg-[#18191D] text-white shadow-xs'
                                : 'text-[#64748B]'
                            }`}
                          >
                            Bar
                          </button>
                        </div>
                      </div>
                    }
                  />

                  <div className="flex-1 mt-5 min-h-[290px]">
                    {!hasTrendActivity ? (
                      <EmptyState
                        icon={BarChart3}
                        title="Belum ada pergerakan arus kas"
                        description="Catat transaksi pertama atau isi data contoh untuk melihat grafik tren pemasukan dan pengeluaran."
                        actionLabel="Catat Transaksi"
                        actionIcon={Plus}
                        onAction={() => navigate('/transactions?action=new')}
                      />
                    ) : (
                      <>
                        <div className="flex items-center gap-5 text-xs font-medium text-[#64748B] mb-3">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                            Pemasukan
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#D21624]" />
                            Pengeluaran
                          </span>
                        </div>
                        <div className="h-[215px] sm:h-[260px] w-full">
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
                                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                                <XAxis
                                  dataKey="label"
                                  tick={{ fontSize: 11, fill: '#64748B' }}
                                  axisLine={false}
                                  tickLine={false}
                                  minTickGap={18}
                                />
                                <YAxis
                                  tickFormatter={formatCompactIDR}
                                  tick={{ fontSize: 11, fill: '#64748B' }}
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
                                    borderRadius: '12px',
                                    border: '1px solid #E5E7EB',
                                    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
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
                                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                                <XAxis
                                  dataKey="label"
                                  tick={{ fontSize: 11, fill: '#64748B' }}
                                  axisLine={false}
                                  tickLine={false}
                                  minTickGap={18}
                                />
                                <YAxis
                                  tickFormatter={formatCompactIDR}
                                  tick={{ fontSize: 11, fill: '#64748B' }}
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
                                    borderRadius: '12px',
                                    border: '1px solid #E5E7EB',
                                    fontSize: '12px',
                                  }}
                                />
                                <Bar dataKey="income" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={26} />
                                <Bar dataKey="expense" fill="#D21624" radius={[6, 6, 0, 0]} maxBarSize={26} />
                              </BarChart>
                            )}
                          </ResponsiveContainer>
                        </div>
                      </>
                    )}
                  </div>
                </Card>
              </motion.div>
            )}

            {activeTab === 'composition' && (
              <motion.div
                key="composition"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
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
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        <div className="h-[220px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={analytics.expenseByCategory}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={56}
                                outerRadius={86}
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
                                  borderRadius: '12px',
                                  border: '1px solid #E5E7EB',
                                  fontSize: '12px',
                                }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>

                        <div className="space-y-2.5">
                          {analytics.expenseByCategory.map((cat, idx) => (
                            <div
                              key={cat.name}
                              className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#F1F5F9] last:border-0"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{
                                    backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                                  }}
                                />
                                <span className="text-[#18191D] font-semibold truncate">{cat.name}</span>
                              </div>
                              <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                                <span className="text-[#64748B]">{cat.percentage}%</span>
                                <span className="font-bold text-[#18191D]">
                                  {formatIDR(cat.value)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              </motion.div>
            )}

            {activeTab === 'transactions' && (
              <motion.div
                key="transactions"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <Card padding="p-0">
                  <div className="p-5 pb-3.5 flex items-center justify-between border-b border-[#F1F5F9]">
                    <div>
                      <h2 className="text-base font-bold text-[#18191D]">Transaksi Terakhir</h2>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        6 aktivitas kas masuk, keluar, dan transfer terbaru.
                      </p>
                    </div>
                    <Link
                      to="/transactions"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#F06418] hover:underline"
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
                    <div className="divide-y divide-[#F1F5F9]">
                      {recentTx.map((tx) => (
                        <div
                          key={tx.id}
                          className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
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
                              <p className="font-semibold text-sm text-[#18191D] truncate">
                                {tx.description || tx.category_name || 'Transaksi Kas'}
                              </p>
                            </div>
                            <p className="text-xs text-[#64748B] mt-1">
                              {tx.transaction_date} • {tx.wallet_name}
                              {tx.to_wallet_name ? ` → ${tx.to_wallet_name}` : ''}
                              {tx.category_name ? ` • ${tx.category_name}` : ''}
                            </p>
                          </div>
                          <span
                            className={`font-bold text-sm tabular-nums shrink-0 ${
                              tx.type === 'in'
                                ? 'text-emerald-600'
                                : tx.type === 'out'
                                  ? 'text-[#D21624]'
                                  : 'text-sky-600'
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Slide-Over Drawer: Wallets */}
      <Drawer
        open={activeDrawer === 'wallets'}
        onClose={() => setActiveDrawer(null)}
        title="Dompet & Rekening Kas"
        subtitle="Klik dompet untuk membuka mutasi dan buku kas."
        footer={
          <Link to="/wallets" className="w-full">
            <Button variant="emerald" className="w-full" icon={Wallet}>
              Kelola Semua Dompet
            </Button>
          </Link>
        }
      >
        <div className="divide-y divide-[#F1F5F9]">
          {walletsData.wallets.map((w) => (
            <Link
              key={w.id}
              to={`/wallets/${w.id}`}
              className="flex items-center justify-between py-3.5 px-2 -mx-2 rounded-xl hover:bg-[#F8FAFC] transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-sm font-semibold text-[#18191D] truncate">{w.name}</span>
                <Badge tone="slate">{w.type}</Badge>
              </div>
              <span className="text-sm font-bold text-[#18191D] tabular-nums">
                {formatIDR(w.balance)}
              </span>
            </Link>
          ))}
          {!walletsData.wallets.length && (
            <EmptyState
              icon={Wallet}
              title="Belum ada dompet"
              description="Buat dompet kas tunai, rekening bank, atau QRIS untuk mulai mencatat."
              actionLabel="Tambah Dompet"
              actionIcon={Plus}
              onAction={() => navigate('/wallets')}
            />
          )}
        </div>
      </Drawer>

      {/* Slide-Over Drawer: Kasbon */}
      <Drawer
        open={activeDrawer === 'debts'}
        onClose={() => setActiveDrawer(null)}
        title="Ringkasan Kasbon Aktif"
        subtitle="Piutang pelanggan dan hutang ke supplier yang belum lunas."
        footer={
          <Link to="/debts" className="w-full">
            <Button variant="primary" className="w-full" icon={HandCoins}>
              Buka Halaman Kasbon
            </Button>
          </Link>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#FFF2EA]/70 border border-[#F06418]/20 p-4">
              <span className="text-xs font-semibold text-[#64748B] block">Piutang</span>
              <p className="text-lg font-extrabold text-[#F06418] tabular-nums mt-1">
                {formatIDR(totalReceivable)}
              </p>
            </div>
            <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-4">
              <span className="text-xs font-semibold text-[#64748B] block">Hutang</span>
              <p className="text-lg font-extrabold text-[#D21624] tabular-nums mt-1">
                {formatIDR(totalPayable)}
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {debts.slice(0, 6).map((d) => (
              <div key={d.id} className="py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#18191D] truncate">
                    {d.contact_name || d.description || 'Catatan Kasbon'}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {d.type === 'receivable' ? 'Piutang Pelanggan' : 'Hutang Supplier'}
                  </p>
                </div>
                <span
                  className={`text-xs font-bold tabular-nums shrink-0 ${
                    d.type === 'receivable' ? 'text-[#F06418]' : 'text-[#D21624]'
                  }`}
                >
                  {formatIDR(d.remaining_amount)}
                </span>
              </div>
            ))}
            {!debts.length && (
              <p className="text-xs text-[#64748B] py-6 text-center">
                Tidak ada kasbon aktif saat ini.
              </p>
            )}
          </div>
        </div>
      </Drawer>

      {/* Slide-Over Drawer: Tagihan Rutin */}
      <Drawer
        open={activeDrawer === 'bills'}
        onClose={() => setActiveDrawer(null)}
        title="Pengingat Tagihan Rutin"
        subtitle="Tagihan bulanan seperti listrik, air, internet, atau sewa."
        footer={
          <Link to="/planning" className="w-full">
            <Button variant="emerald" className="w-full" icon={BellRing}>
              Kelola Tagihan & Anggaran
            </Button>
          </Link>
        }
      >
        {!bills.length ? (
          <EmptyState
            icon={BellRing}
            title="Belum ada tagihan rutin"
            description="Tambahkan jadwal tagihan bulanan agar tidak terlewat."
            actionLabel="Atur Tagihan"
            actionIcon={Plus}
            onAction={() => navigate('/planning')}
          />
        ) : (
          <div className="space-y-2.5">
            {bills.map((bill) => (
              <div
                key={bill.id}
                className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#18191D] truncate">{bill.title}</p>
                  <p className="text-[11px] text-[#64748B]">
                    Jatuh tempo tgl {bill.due_day} tiap bulan
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-[#18191D] tabular-nums">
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
                    className="mt-1"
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
      </Drawer>

      {/* Slide-Over Drawer: Panduan Memulai */}
      <Drawer
        open={activeDrawer === 'onboarding'}
        onClose={() => setActiveDrawer(null)}
        title="Panduan Memulai di KasUs"
        subtitle={`${ob.completedCount} dari ${ob.totalSteps} langkah selesai (${obProgressPct}%)`}
        footer={
          ob.completedCount === ob.totalSteps ? (
            <div className="w-full flex items-center justify-end">
              <Button variant="secondary" size="sm" onClick={handleDismissOnboarding}>
                Tutup Permanen
              </Button>
            </div>
          ) : null
        }
      >
        <div className="space-y-4">
          <div className="w-full h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F06418] to-[#FB923C] transition-all duration-500"
              style={{ width: `${obProgressPct}%` }}
            />
          </div>

          <div className="space-y-3">
            {onboardingSteps.map((step, idx) => (
              <div
                key={step.key}
                className={`rounded-xl border p-4 flex flex-col gap-3 transition-colors ${
                  step.done
                    ? 'bg-emerald-50/50 border-emerald-200/80'
                    : 'bg-[#F8FAFC] border-[#E5E7EB]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {step.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#B8BEB6] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p
                      className={`text-xs font-bold ${
                        step.done ? 'text-emerald-900 line-through' : 'text-[#18191D]'
                      }`}
                    >
                      0{idx + 1}. {step.title}
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-1 leading-relaxed">{step.desc}</p>
                  </div>
                </div>

                {!step.done && (
                  <Link
                    to={step.to}
                    onClick={() => setActiveDrawer(null)}
                    className="inline-flex items-center justify-between text-xs font-bold text-white bg-[#18191D] hover:bg-[#F06418] px-3 py-2 rounded-lg transition-colors"
                  >
                    <span>{step.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </Drawer>
    </AppShell>
  );
}
