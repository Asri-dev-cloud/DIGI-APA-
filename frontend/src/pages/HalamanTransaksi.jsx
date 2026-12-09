import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Minus,
  Image as ImageIcon,
  Trash2,
  Pencil,
  Search,
  RotateCcw,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  Lock,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import {
  Card,
  Button,
  Badge,
  Drawer,
  Modal,
  DataTable,
  ActionMenu,
  EmptyState,
  InfoTooltip,
} from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage, getAssetUrl } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

const TYPE_TABS = [
  { key: '', label: 'Semua' },
  { key: 'in', label: 'Kas Masuk' },
  { key: 'out', label: 'Kas Keluar' },
  { key: 'transfer', label: 'Transfer' },
];

export default function TransactionsPage() {
  const { isOwner } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [transactions, setTransactions] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterWalletId, setFilterWalletId] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [filterType, setFilterType] = useState('');
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);

  // Drawer Form (Create or Edit)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [txType, setTxType] = useState('in');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);

  // Receipt Preview Modal
  const [previewUrl, setPreviewUrl] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      if (filterWalletId) params.set('walletId', filterWalletId);
      if (filterCategoryId) params.set('categoryId', filterCategoryId);
      if (filterType) params.set('type', filterType);

      const [tRes, wRes, cRes] = await Promise.all([
        api.get(`/transactions?${params.toString()}`),
        api.get('/wallets'),
        api.get('/categories'),
      ]);

      setTransactions(tRes.data.transactions || []);
      const wList = wRes.data.wallets || [];
      setWallets(wList);
      setCategories(cRes.data.categories || []);
      setWalletId((prev) => {
        if (prev && wList.some((w) => String(w.id) === String(prev))) return prev;
        return wList.length ? String(wList[0].id) : '';
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat transaksi.'));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, filterWalletId, filterCategoryId, filterType]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleSync = () => loadData();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadData();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadData]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreateDrawer();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openCreateDrawer = (presetType = 'in') => {
    setEditingTx(null);
    setTxType(presetType);
    setCategoryId('');
    setAmount('');
    setTxDate(new Date().toISOString().slice(0, 10));
    setDescription('');
    setReceiptFile(null);
    if (wallets.length && !walletId) {
      setWalletId(String(wallets[0].id));
    }
    setDrawerOpen(true);
  };

  const openEditDrawer = (tx) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setWalletId(String(tx.wallet_id));
    setCategoryId(tx.category_id ? String(tx.category_id) : '');
    setAmount(String(tx.amount));
    setTxDate(tx.transaction_date);
    setDescription(tx.description || '');
    setReceiptFile(null);
    setDrawerOpen(true);
  };

  const filteredCategoriesForForm = categories.filter((c) => c.type === txType);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('type', txType);
      formData.append('walletId', walletId);
      if (categoryId) formData.append('categoryId', categoryId);
      formData.append('amount', amount);
      formData.append('transactionDate', txDate);
      if (description) formData.append('description', description);
      if (receiptFile) formData.append('receipt', receiptFile);

      if (editingTx) {
        const { data } = await api.put(`/transactions/${editingTx.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(data.message);
      } else {
        const { data } = await api.post('/transactions', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(data.message);
      }

      setDrawerOpen(false);
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menyimpan transaksi.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const { data } = await api.delete(`/transactions/${id}`);
      toast.success(data.message);
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setFilterWalletId('');
    setFilterCategoryId('');
    setFilterType('');
  };

  const visibleTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (t) =>
        String(t.description || '').toLowerCase().includes(q) ||
        String(t.category_name || '').toLowerCase().includes(q) ||
        String(t.wallet_name || '').toLowerCase().includes(q) ||
        String(t.actor_name || '').toLowerCase().includes(q)
    );
  }, [transactions, searchQuery]);

  const kpi = useMemo(() => {
    const totalIn = visibleTransactions
      .filter((t) => t.type === 'in')
      .reduce((acc, t) => acc + Number(t.amount || 0), 0);
    const totalOut = visibleTransactions
      .filter((t) => t.type === 'out')
      .reduce((acc, t) => acc + Number(t.amount || 0), 0);
    return { totalIn, totalOut, net: totalIn - totalOut };
  }, [visibleTransactions]);

  const flowSum = kpi.totalIn + kpi.totalOut;
  const inPct = flowSum > 0 ? Math.round((kpi.totalIn / flowSum) * 100) : 0;

  const hasAdvancedFilter = Boolean(startDate || endDate || filterWalletId || filterCategoryId);
  const hasActiveFilter = Boolean(searchQuery || filterType || hasAdvancedFilter);
  const activeFilterCount = [startDate, endDate, filterWalletId, filterCategoryId].filter(Boolean).length;

  const columns = [
    {
      key: 'transaction_date',
      header: 'Tanggal',
      render: (tx) => (
        <span className="text-xs font-medium text-stone-600 tabular-nums whitespace-nowrap">
          {tx.transaction_date}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Tipe',
      render: (tx) => (
        <Badge
          tone={tx.type === 'in' ? 'emerald' : tx.type === 'out' ? 'rose' : 'blue'}
          dot
        >
          {tx.type === 'in' ? 'Masuk' : tx.type === 'out' ? 'Keluar' : 'Transfer'}
        </Badge>
      ),
    },
    {
      key: 'description',
      header: 'Keterangan & Kategori',
      render: (tx) => (
        <div className="min-w-[180px] max-w-xs">
          <p className="font-semibold text-[#0F4C36] text-sm truncate">
            {tx.description || tx.category_name || 'Transaksi Kas'}
          </p>
          <p className="text-xs text-stone-500 truncate mt-0.5">
            {tx.category_name || (tx.type === 'transfer' ? 'Transfer Dompet' : 'Tanpa Kategori')} •
            Oleh {tx.actor_name}
          </p>
        </div>
      ),
    },
    {
      key: 'wallet_name',
      header: 'Dompet',
      render: (tx) => (
        <span className="text-xs font-medium text-stone-700 whitespace-nowrap">
          {tx.wallet_name}
          {tx.to_wallet_name ? ` → ${tx.to_wallet_name}` : ''}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Nominal',
      align: 'right',
      render: (tx) => (
        <span
          className={`font-bold text-sm tabular-nums whitespace-nowrap ${
            tx.type === 'in'
              ? 'text-emerald-600'
              : tx.type === 'out'
                ? 'text-[#D21624]'
                : 'text-sky-600'
          }`}
        >
          {tx.type === 'in' ? '+' : tx.type === 'out' ? '-' : '⇄'} {formatIDR(tx.amount)}
        </span>
      ),
    },
    {
      key: 'receipt',
      header: 'Nota',
      align: 'center',
      render: (tx) =>
        tx.receipt_url ? (
          <button
            type="button"
            onClick={() => setPreviewUrl(getAssetUrl(tx.receipt_url))}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C36] bg-[#A3D929]/30 hover:bg-[#A3D929]/50 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Lihat</span>
          </button>
        ) : (
          <span className="text-xs text-stone-300">—</span>
        ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (tx) => (
        <ActionMenu
          items={[
            tx.receipt_url && {
              label: 'Lihat Bukti Nota',
              icon: ImageIcon,
              onClick: () => setPreviewUrl(getAssetUrl(tx.receipt_url)),
            },
            isOwner &&
              tx.type !== 'transfer' && {
                label: 'Edit Transaksi',
                icon: Pencil,
                onClick: () => openEditDrawer(tx),
              },
            isOwner && {
              label: 'Hapus Transaksi',
              icon: Trash2,
              danger: true,
              onClick: () => handleDelete(tx.id),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <AppShell
      title="Kas Masuk & Keluar"
      subtitle="Catat penjualan harian, belanja bahan, dan biaya operasional."
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={Minus}
            onClick={() => openCreateDrawer('out')}
            className="hidden sm:inline-flex"
          >
            Kas Keluar
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => openCreateDrawer('in')}
          >
            Catat Masuk
          </Button>
        </div>
      }
    >
      {/* Hero Summary: Lime Pattern Card (7 cols) + Open Borderless Totals (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-6 shadow-[0_16px_38px_-14px_rgba(163,217,41,0.45)] overflow-hidden flex flex-col justify-between gap-4">
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-30">
            <defs>
              <pattern
                id="txBasketweave"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect x="2" y="2" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                <rect x="2" y="6.7" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                <rect x="2" y="11.4" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                <rect x="18" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                <rect x="22.7" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                <rect x="27.4" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                <rect x="2" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                <rect x="6.7" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                <rect x="11.4" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                <rect x="18" y="18" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                <rect x="18" y="22.7" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                <rect x="18" y="27.4" width="12" height="2.6" rx="1" fill="#FFFFFF" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#txBasketweave)" />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
          />

          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F4C36]/75">
                  Selisih Arus Kas
                </span>
                <InfoTooltip
                  title="Selisih Arus Kas"
                  text="Total Kas Masuk dikurangi Kas Keluar sesuai filter yang sedang aktif."
                />
              </div>
              <p
                className={`text-[26px] sm:text-4xl font-extrabold tabular-nums tracking-tight mt-1 leading-tight ${
                  kpi.net >= 0 ? 'text-[#0F4C36]' : 'text-[#9F1239]'
                }`}
              >
                {formatIDR(kpi.net)}
              </p>
            </div>

            <span className="rounded-full bg-[#0F4C36]/10 border border-[#0F4C36]/15 px-3 py-1 text-[11px] font-bold text-[#0F4C36] tabular-nums shrink-0">
              {visibleTransactions.length} Aktivitas
            </span>
          </div>

          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#0F4C36]/80">
              <span>Perbandingan Masuk vs Keluar</span>
              <span className="tabular-nums font-bold text-[#0F4C36]">
                {flowSum > 0 ? `${inPct}% Masuk • ${100 - inPct}% Keluar` : 'Belum ada data'}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/50 overflow-hidden flex">
              {flowSum > 0 && (
                <>
                  <div className="h-full bg-[#0F4C36] transition-all duration-500" style={{ width: `${inPct}%` }} />
                  <div className="h-full bg-white/85 transition-all duration-500" style={{ width: `${100 - inPct}%` }} />
                </>
              )}
            </div>
          </div>
        </div>

        {/* Open Borderless Totals + Quick Action Pills (No extra boxes!) */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3 px-1">
          <div className="divide-y divide-[#E6DFCE]">
            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-emerald-100/80 text-emerald-700 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-xs font-semibold text-[#0F4C36] block">Total Kas Masuk</span>
                  <span className="text-[11px] text-stone-500">Sesuai filter aktif</span>
                </div>
              </div>
              <span className="text-base sm:text-lg font-extrabold text-emerald-700 tabular-nums">
                {formatIDR(kpi.totalIn)}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-rose-100/80 text-[#D21624] flex items-center justify-center shrink-0">
                  <TrendingDown className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-xs font-semibold text-[#0F4C36] block">Total Kas Keluar</span>
                  <span className="text-[11px] text-stone-500">Sesuai filter aktif</span>
                </div>
              </div>
              <span className="text-base sm:text-lg font-extrabold text-[#D21624] tabular-nums">
                {formatIDR(kpi.totalOut)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:hidden">
            <Button variant="primary" size="sm" icon={Plus} onClick={() => openCreateDrawer('in')}>
              Catat Masuk
            </Button>
            <Button variant="secondary" size="sm" icon={Minus} onClick={() => openCreateDrawer('out')}>
              Kas Keluar
            </Button>
          </div>
        </div>
      </div>

      {/* Open Type Tabs + Compact Search & Filter Toggle (No heavy outer box) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Type Pill Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden">
            {TYPE_TABS.map((tab) => {
              const isSelected = filterType === tab.key;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => setFilterType(tab.key)}
                  className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected ? 'text-[#0F4C36] font-bold' : 'text-stone-600 hover:text-[#0F4C36]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="txTypeTab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#A3D929] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search + Filter Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari keterangan, dompet..."
                className="w-full rounded-full border border-[#E6DFCE] bg-white pl-8 pr-3 py-1.5 text-xs text-[#0F4C36] placeholder:text-stone-400 focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedFilter((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                showAdvancedFilter || hasAdvancedFilter
                  ? 'bg-[#0F4C36] text-white border-[#0F4C36]'
                  : 'bg-white text-[#0F4C36] border-[#E6DFCE] hover:border-[#0F4C36]/40'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-[#A3D929] text-[#0F4C36] px-1.5 text-[10px] font-bold tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filter"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white border border-[#E6DFCE] text-stone-500 hover:text-[#D21624] cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Advanced Filters */}
        <AnimatePresence initial={false}>
          {showAdvancedFilter && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              <div className="pt-1 pb-2 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  aria-label="Dari tanggal"
                  className="rounded-xl border border-[#E6DFCE] px-3 py-2 text-xs text-[#0F4C36] bg-white focus:outline-none focus:border-[#0F4C36]"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  aria-label="Sampai tanggal"
                  className="rounded-xl border border-[#E6DFCE] px-3 py-2 text-xs text-[#0F4C36] bg-white focus:outline-none focus:border-[#0F4C36]"
                />
                <select
                  value={filterWalletId}
                  onChange={(e) => setFilterWalletId(e.target.value)}
                  className="rounded-xl border border-[#E6DFCE] px-3 py-2 text-xs text-[#0F4C36] bg-white focus:outline-none focus:border-[#0F4C36]"
                >
                  <option value="">Semua Dompet</option>
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
                <select
                  value={filterCategoryId}
                  onChange={(e) => setFilterCategoryId(e.target.value)}
                  className="rounded-xl border border-[#E6DFCE] px-3 py-2 text-xs text-[#0F4C36] bg-white focus:outline-none focus:border-[#0F4C36]"
                >
                  <option value="">Semua Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!isOwner && (
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-500">
            <Lock className="w-3 h-3" /> Staf hanya dapat mencatat transaksi baru.
          </div>
        )}
      </div>

      {/* Desktop DataTable */}
      <Card padding="p-0" className="hidden md:block overflow-hidden">
        <DataTable
          columns={columns}
          data={visibleTransactions}
          loading={loading}
          loadingText="Memuat riwayat transaksi kas..."
          emptyState={
            <EmptyState
              icon={ArrowLeftRight}
              title={
                hasActiveFilter
                  ? 'Tidak ada transaksi yang cocok dengan filter'
                  : 'Belum ada transaksi kas tercatat'
              }
              description={
                hasActiveFilter
                  ? 'Coba ubah rentang tanggal atau hapus filter pencarian untuk melihat semua catatan.'
                  : 'Halaman ini menyimpan seluruh uang masuk dari penjualan dan uang keluar untuk belanja bahan atau operasional toko.'
              }
              actionLabel={hasActiveFilter ? 'Reset Filter' : 'Catat Transaksi Pertama'}
              actionIcon={hasActiveFilter ? RotateCcw : Plus}
              onAction={hasActiveFilter ? resetFilters : () => openCreateDrawer('in')}
            />
          }
        />
      </Card>

      {/* Mobile Clean Feed List (No cramped horizontal table) */}
      <div className="md:hidden">
        {loading ? (
          <Card className="py-12 text-center text-xs text-stone-500">
            Memuat riwayat transaksi kas...
          </Card>
        ) : !visibleTransactions.length ? (
          <Card padding="p-2">
            <EmptyState
              icon={ArrowLeftRight}
              title={
                hasActiveFilter
                  ? 'Tidak ada transaksi yang cocok'
                  : 'Belum ada transaksi kas'
              }
              description={
                hasActiveFilter
                  ? 'Coba ubah atau reset filter pencarian.'
                  : 'Catat pemasukan atau pengeluaran pertama Anda.'
              }
              actionLabel={hasActiveFilter ? 'Reset Filter' : 'Catat Transaksi'}
              actionIcon={hasActiveFilter ? RotateCcw : Plus}
              onAction={hasActiveFilter ? resetFilters : () => openCreateDrawer('in')}
            />
          </Card>
        ) : (
          <div className="rounded-2xl bg-white border border-[#E6DFCE] divide-y divide-[#EFEAD8] overflow-hidden">
            {visibleTransactions.map((tx) => (
              <div key={tx.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Badge
                      tone={tx.type === 'in' ? 'emerald' : tx.type === 'out' ? 'rose' : 'blue'}
                      dot
                    >
                      {tx.type === 'in' ? 'Masuk' : tx.type === 'out' ? 'Keluar' : 'Transfer'}
                    </Badge>
                    <span className="text-[11px] text-stone-400 tabular-nums">
                      {tx.transaction_date}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0F4C36] truncate mt-1">
                    {tx.description || tx.category_name || 'Transaksi Kas'}
                  </p>
                  <p className="text-[11px] text-stone-500 truncate mt-0.5">
                    {tx.wallet_name}
                    {tx.to_wallet_name ? ` → ${tx.to_wallet_name}` : ''}
                    {tx.category_name ? ` • ${tx.category_name}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="text-right">
                    <span
                      className={`text-sm font-bold tabular-nums block ${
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
                    {tx.receipt_url && (
                      <button
                        type="button"
                        onClick={() => setPreviewUrl(getAssetUrl(tx.receipt_url))}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#0F4C36] underline mt-0.5 cursor-pointer"
                      >
                        <ImageIcon className="w-3 h-3" /> Nota
                      </button>
                    )}
                  </div>

                  {isOwner && (
                    <ActionMenu
                      items={[
                        tx.receipt_url && {
                          label: 'Lihat Bukti Nota',
                          icon: ImageIcon,
                          onClick: () => setPreviewUrl(getAssetUrl(tx.receipt_url)),
                        },
                        tx.type !== 'transfer' && {
                          label: 'Edit Transaksi',
                          icon: Pencil,
                          onClick: () => openEditDrawer(tx),
                        },
                        {
                          label: 'Hapus Transaksi',
                          icon: Trash2,
                          danger: true,
                          onClick: () => handleDelete(tx.id),
                        },
                      ]}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Slide-over Drawer for Create / Edit Transaction */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingTx ? 'Edit Transaksi Kas' : 'Catat Transaksi Kas'}
        subtitle="Saldo dompet yang dipilih akan otomatis bertambah atau berkurang."
      >
        <form id="tx-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FAF7E8] border border-[#E6DFCE]">
            <button
              type="button"
              onClick={() => {
                setTxType('in');
                setCategoryId('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                txType === 'in'
                  ? 'bg-[#A3D929] text-[#0F4C36] shadow-xs'
                  : 'text-stone-600 hover:text-[#0F4C36]'
              }`}
            >
              Kas Masuk (+)
            </button>
            <button
              type="button"
              onClick={() => {
                setTxType('out');
                setCategoryId('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                txType === 'out'
                  ? 'bg-[#D21624] text-white shadow-xs'
                  : 'text-stone-600 hover:text-[#0F4C36]'
              }`}
            >
              Kas Keluar (-)
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
              Dompet / Rekening Kas
            </label>
            <select
              required
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({formatIDR(w.balance)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">Kategori</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
            >
              <option value="">-- Pilih Kategori --</option>
              {filteredCategoriesForForm.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                Nominal (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="50000"
                className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#0F4C36]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">Tanggal</label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">Keterangan</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Beli kemasan box 100 pcs / Penjualan sore"
              className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4C36]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
              Foto Bukti Struk / Nota (Opsional)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#E6DFCE] file:bg-[#FAF7E8] file:font-semibold file:text-[#0F4C36] hover:file:bg-[#EFEAD8]"
            />
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-[#EFEAD8] flex items-center justify-end gap-2.5">
          <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
            Batal
          </Button>
          <Button type="submit" form="tx-form" variant="primary" loading={submitting}>
            {editingTx ? 'Simpan Perubahan' : 'Simpan Transaksi'}
          </Button>
        </div>
      </Drawer>

      {/* Receipt Image Preview Modal */}
      <Modal
        open={Boolean(previewUrl)}
        onClose={() => setPreviewUrl(null)}
        title="Bukti Struk / Nota"
        size="lg"
      >
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Bukti transaksi"
            className="w-full max-h-[70vh] object-contain rounded-xl border border-[#E6DFCE] bg-[#FAF7E8]"
          />
        )}
      </Modal>
    </AppShell>
  );
}
