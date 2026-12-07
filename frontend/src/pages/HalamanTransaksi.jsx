import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Image as ImageIcon,
  Trash2,
  Pencil,
  Search,
  RotateCcw,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  Lock,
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
import { api, formatIDR, getApiErrorMessage, getAssetUrl } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

export default function TransactionsPage() {
  const { isOwner } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [transactions, setTransactions] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterWalletId, setFilterWalletId] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [filterType, setFilterType] = useState('');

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
      if (wList.length && !walletId) {
        setWalletId(String(wList[0].id));
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat transaksi.'));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, filterWalletId, filterCategoryId, filterType, walletId]);

  useEffect(() => {
    loadData();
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

  const handleSeedDemo = async () => {
    setSeedingDemo(true);
    try {
      const { data } = await api.post('/store/seed-demo');
      toast.success(data.message);
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSeedingDemo(false);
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

  const hasActiveFilter = Boolean(
    searchQuery || startDate || endDate || filterWalletId || filterCategoryId || filterType
  );

  const columns = [
    {
      key: 'transaction_date',
      header: 'Tanggal',
      render: (tx) => (
        <span className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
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
          <p className="font-semibold text-slate-900 text-sm truncate">
            {tx.description || tx.category_name || 'Transaksi Kas'}
          </p>
          <p className="text-xs text-slate-500 truncate mt-0.5">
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
        <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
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
          className={`font-semibold text-sm tabular-nums whitespace-nowrap ${
            tx.type === 'in'
              ? 'text-emerald-600'
              : tx.type === 'out'
              ? 'text-rose-600'
              : 'text-blue-600'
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
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1664B0] hover:text-[#114F8C] bg-[#E4EEF8] hover:bg-[#D0E2F5] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Lihat</span>
          </button>
        ) : (
          <span className="text-xs text-slate-300">—</span>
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
      subtitle="Catat penjualan harian, belanja bahan, dan biaya operasional lengkap dengan foto struk."
      actions={
        <button
          type="button"
          onClick={() => openCreateDrawer('in')}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] hover:bg-black text-white text-xs font-bold px-4 py-2 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#1664B0]" />
          <span>Catat Transaksi</span>
        </button>
      }
    >
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-[#EFE8DE]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Kas Masuk
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-bold text-emerald-600 tabular-nums mt-2">
            {formatIDR(kpi.totalIn)}
          </p>
        </Card>

        <Card className="bg-[#EFE8DE]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Kas Keluar
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-bold text-rose-600 tabular-nums mt-2">
            {formatIDR(kpi.totalOut)}
          </p>
        </Card>

        <Card variant="dark">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1664B0]">
                Selisih Arus Kas
              </span>
              <InfoTooltip
                title="Selisih Arus Kas"
                text="Total Kas Masuk dikurangi Kas Keluar sesuai filter yang sedang aktif. Transfer antar dompet tidak memengaruhi selisih ini."
              />
            </div>
            <div className="w-8 h-8 rounded-lg bg-[#1664B0] text-[#EFE8DE] flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
          </div>
          <p
            className={`text-xl font-bold tabular-nums mt-2 ${
              kpi.net >= 0 ? 'text-white' : 'text-rose-400'
            }`}
          >
            {formatIDR(kpi.net)}
          </p>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card padding="p-0" className="overflow-hidden">
        {/* Filter Toolbar */}
        <div className="p-4 border-b border-[#D7CEC0] bg-[#EFE8DE]/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari keterangan, kategori, dompet..."
                className="w-full rounded-full border border-[#D7CEC0] bg-white pl-9 pr-3.5 py-2 text-xs text-[#111111] placeholder:text-slate-400 focus:outline-none focus:border-[#D21624] transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isOwner && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                  <Lock className="w-3 h-3" /> Staf hanya bisa mencatat transaksi baru
                </span>
              )}
              {hasActiveFilter && (
                <Button variant="ghost" size="xs" icon={RotateCcw} onClick={resetFilters}>
                  Reset Filter
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Dari tanggal"
              className="rounded-[10px] border border-slate-200 px-3 py-2 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#1664B0]"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="Sampai tanggal"
              className="rounded-[10px] border border-slate-200 px-3 py-2 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#1664B0]"
            />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="rounded-[10px] border border-slate-200 px-3 py-2 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#1664B0]"
            >
              <option value="">Semua Tipe</option>
              <option value="in">Kas Masuk</option>
              <option value="out">Kas Keluar</option>
              <option value="transfer">Transfer Antar Dompet</option>
            </select>
            <select
              value={filterWalletId}
              onChange={(e) => setFilterWalletId(e.target.value)}
              className="rounded-[10px] border border-slate-200 px-3 py-2 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#1664B0]"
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
              className="rounded-[10px] border border-slate-200 px-3 py-2 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#1664B0]"
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* DataTable */}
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
              onSeedDemo={!hasActiveFilter ? handleSeedDemo : undefined}
              seedingDemo={seedingDemo}
            />
          }
        />
      </Card>

      {/* Slide-over Drawer for Create / Edit Transaction */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingTx ? 'Edit Transaksi Kas' : 'Catat Transaksi Kas'}
        subtitle="Saldo dompet yang dipilih akan otomatis bertambah atau berkurang."
      >
        <form id="tx-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => {
                setTxType('in');
                setCategoryId('');
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                txType === 'in'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                txType === 'out'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kas Keluar (-)
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Dompet / Rekening Kas
            </label>
            <select
              required
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({formatIDR(w.balance)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kategori</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nominal (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="50000"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tanggal</label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Keterangan</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Beli kemasan box 100 pcs / Penjualan sore"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Foto Bukti Struk / Nota (Opsional)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-200 file:bg-slate-50 file:font-semibold file:text-slate-700 hover:file:bg-slate-100"
            />
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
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
            className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200 bg-slate-50"
          />
        )}
      </Modal>
    </AppShell>
  );
}
