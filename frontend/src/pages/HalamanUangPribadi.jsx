import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCheck,
  Plus,
  Search,
  TrendingUp,
  TrendingDown,
  Wallet,
  ShieldCheck,
  Pencil,
  Trash2,
  Loader2,
  RotateCcw,
  Link2,
  ArrowRightLeft,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import {
  Card,
  CardHeader,
  Button,
  Badge,
  Drawer,
  DataTable,
  ActionMenu,
  EmptyState,
  InfoTooltip,
} from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

const TYPE_TABS = [
  { key: '', label: 'Semua' },
  { key: 'in', label: 'Pemasukan Pribadi' },
  { key: 'out', label: 'Pengeluaran Pribadi' },
];

const PERSONAL_CATEGORIES = {
  in: [
    'Gaji / Prive Usaha',
    'Bonus & Komisi',
    'Hasil Investasi',
    'Hadiah & Lainnya',
  ],
  out: [
    'Kebutuhan Rumah Tangga',
    'Makan & Minum',
    'Transportasi & Bensin',
    'Kesehatan & Keluarga',
    'Tabungan & Investasi',
    'Setor Modal Usaha',
    'Hiburan & Gaya Hidup',
    'Lainnya',
  ],
};

const PERSONAL_SOURCES = [
  'Dompet Pribadi',
  'Rekening Pribadi',
  'E-Wallet Pribadi',
  'Tabungan Pribadi',
];

export default function PersonalFinancePage() {
  const { isOwner } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, balance: 0 });
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [businessWallets, setBusinessWallets] = useState([]);

  const [filterType, setFilterType] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Drawer form state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [txType, setTxType] = useState('out');
  const [category, setCategory] = useState(PERSONAL_CATEGORIES.out[0]);
  const [source, setSource] = useState(PERSONAL_SOURCES[0]);
  const [amount, setAmount] = useState('');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [linkToBusiness, setLinkToBusiness] = useState(false);
  const [businessWalletId, setBusinessWalletId] = useState('');

  const loadPersonal = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterType) params.set('type', filterType);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const [pRes, wRes] = await Promise.all([
        api.get(`/personal?${params.toString()}`),
        api.get('/wallets'),
      ]);
      setTransactions(pRes.data.transactions || []);
      setSummary(pRes.data.summary || { totalIncome: 0, totalExpense: 0, balance: 0 });
      setCategoryBreakdown(pRes.data.categoryBreakdown || []);

      const wList = wRes.data.wallets || [];
      setBusinessWallets(wList);
      setBusinessWalletId((prev) => {
        if (prev && wList.some((w) => String(w.id) === String(prev))) return prev;
        return wList.length ? String(wList[0].id) : '';
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat catatan uang pribadi.'));
    } finally {
      setLoading(false);
    }
  }, [filterType, startDate, endDate]);

  useEffect(() => {
    loadPersonal();
  }, [loadPersonal]);

  useEffect(() => {
    const handleSync = () => loadPersonal();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadPersonal();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadPersonal]);

  const openCreateDrawer = (presetType = 'out') => {
    setEditingTx(null);
    setTxType(presetType);
    setCategory(PERSONAL_CATEGORIES[presetType][0]);
    setSource(PERSONAL_SOURCES[0]);
    setAmount('');
    setTxDate(new Date().toISOString().slice(0, 10));
    setDescription('');
    setLinkToBusiness(false);
    setDrawerOpen(true);
  };

  const openEditDrawer = (tx) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setCategory(tx.category || PERSONAL_CATEGORIES[tx.type][0]);
    setSource(tx.source || PERSONAL_SOURCES[0]);
    setAmount(String(tx.amount));
    setTxDate(tx.transaction_date);
    setDescription(tx.description || '');
    setLinkToBusiness(Boolean(tx.linked_tx_id));
    setDrawerOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        type: txType,
        category,
        source,
        amount: Number(amount),
        transactionDate: txDate,
        description,
      };
      if (!editingTx && linkToBusiness && businessWalletId) {
        payload.businessWalletId = Number(businessWalletId);
      }

      if (editingTx) {
        const { data } = await api.put(`/personal/${editingTx.id}`, payload);
        toast.success(data.message);
      } else {
        const { data } = await api.post('/personal', payload);
        toast.success(data.message);
      }
      setDrawerOpen(false);
      loadPersonal();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menyimpan catatan uang pribadi.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const { data } = await api.delete(`/personal/${id}`);
      toast.success(data.message);
      loadPersonal();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const resetFilters = () => {
    setFilterType('');
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
  };

  const visibleTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter((t) =>
      [t.category, t.source, t.description, t.transaction_date]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [transactions, searchQuery]);

  const columns = [
    {
      key: 'transaction_date',
      header: 'Tanggal',
      render: (t) => (
        <span className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
          {t.transaction_date}
        </span>
      ),
    },
    {
      key: 'category',
      header: 'Kategori & Keterangan',
      render: (t) => (
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={t.type === 'in' ? 'emerald' : 'rose'}>
              {t.type === 'in' ? 'Pemasukan' : 'Pengeluaran'}
            </Badge>
            <span className="text-xs font-bold text-[#18191D] truncate">{t.category}</span>
            {t.linked_tx_id && (
              <Link
                to="/transactions"
                className="inline-flex items-center gap-1 text-[10px] font-bold text-[#D9540E] bg-[#FFF2EA] border border-[#F06418]/25 rounded-full px-2 py-0.5 hover:bg-[#FFE3D1] transition-colors"
                title="Terhubung dengan mutasi kas usaha"
              >
                <Link2 className="w-2.5 h-2.5" />
                <span>Terhubung Kas Usaha</span>
              </Link>
            )}
          </div>
          {t.description && (
            <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-xs">{t.description}</p>
          )}
        </div>
      ),
    },
    {
      key: 'source',
      header: 'Sumber Dana',
      render: (t) => (
        <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">{t.source}</span>
      ),
    },
    {
      key: 'amount',
      header: 'Nominal',
      align: 'right',
      render: (t) => (
        <span
          className={`text-xs font-extrabold tabular-nums whitespace-nowrap ${
            t.type === 'in' ? 'text-emerald-600' : 'text-[#D21624]'
          }`}
        >
          {t.type === 'in' ? '+' : '-'} {formatIDR(t.amount)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (t) => (
        <ActionMenu
          items={[
            { label: 'Edit Catatan', icon: Pencil, onClick: () => openEditDrawer(t) },
            {
              label: t.linked_tx_id ? 'Hapus & Kembalikan Kas Usaha' : 'Hapus',
              icon: Trash2,
              danger: true,
              onClick: () => handleDelete(t.id),
            },
          ]}
        />
      ),
    },
  ];

  const hasActiveFilters = Boolean(filterType || searchQuery || startDate || endDate);

  return (
    <AppShell
      title="Uang Pribadi"
      subtitle="Catat pemasukan & pengeluaran pribadi secara terpisah, atau hubungkan Tarik Prive / Setor Modal ke dompet usaha."
      actions={
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => openCreateDrawer('in')}>
            + Pemasukan Pribadi
          </Button>
          <Button variant="primary" size="sm" icon={Plus} onClick={() => openCreateDrawer('out')}>
            Catat Pengeluaran
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Info Separation Banner */}
        <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200/80 px-4 py-3 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-950 leading-relaxed">
            <span className="font-bold">Terpisah Secara Default, Terhubung Saat Dibutuhkan:</span>{' '}
            Catatan pribadi biasa tidak memengaruhi kas toko. Jika Anda mengaktifkan opsi{' '}
            <span className="font-semibold">Tarik Prive</span> atau{' '}
            <span className="font-semibold">Setor Modal</span>, saldo dompet usaha, Kas Masuk &amp; Keluar, Dashboard, dan Laporan otomatis ikut tersinkron.
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-5 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <span>Saldo Pribadi</span>
                <InfoTooltip text="Selisih antara total pemasukan pribadi dan pengeluaran pribadi Anda pada periode terpilih." />
              </div>
              <p
                className={`text-xl font-extrabold mt-1 tabular-nums ${
                  summary.balance >= 0 ? 'text-[#0F4C36]' : 'text-[#D21624]'
                }`}
              >
                {formatIDR(summary.balance)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#FAF7E8] border border-[#E6DFCE] text-[#0F4C36] flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </Card>

          <Card className="p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Pemasukan Pribadi</p>
              <p className="text-xl font-extrabold text-emerald-600 mt-1 tabular-nums">
                {formatIDR(summary.totalIncome)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/60 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </Card>

          <Card className="p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Pengeluaran Pribadi</p>
              <p className="text-xl font-extrabold text-[#D21624] mt-1 tabular-nums">
                {formatIDR(summary.totalExpense)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-200/60 text-[#D21624] flex items-center justify-center shrink-0">
              <TrendingDown className="w-5 h-5" />
            </div>
          </Card>
        </div>

        {/* Category Breakdown Report Card */}
        {categoryBreakdown.length > 0 && (
          <Card>
            <CardHeader
              title="Ringkasan Laporan per Kategori Pribadi"
              subtitle="Rekap otomatis berdasarkan seluruh catatan pada filter aktif."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {categoryBreakdown.map((item) => (
                <div
                  key={`${item.type}-${item.category}`}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#18191D] truncate">{item.category}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.count} transaksi • {item.type === 'in' ? 'Pemasukan' : 'Pengeluaran'}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-extrabold tabular-nums shrink-0 ${
                      item.type === 'in' ? 'text-emerald-600' : 'text-[#D21624]'
                    }`}
                  >
                    {item.type === 'in' ? '+' : '-'} {formatIDR(item.total)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Filter Bar + Table */}
        <Card className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 bg-[#FAF7E8] p-1 rounded-xl border border-[#E6DFCE] w-fit">
              {TYPE_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterType(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    filterType === tab.key
                      ? 'bg-[#0F4C36] text-white shadow-xs'
                      : 'text-stone-600 hover:text-[#0F4C36]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kategori / catatan..."
                  className="w-full sm:w-52 pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="Dari tanggal"
                className="px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0F4C36]"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="Sampai tanggal"
                className="px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0F4C36]"
              />
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" icon={RotateCcw} onClick={resetFilters}>
                  Reset
                </Button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#F06418]" />
              <span>Memuat catatan uang pribadi...</span>
            </div>
          ) : !visibleTransactions.length ? (
            <EmptyState
              icon={UserCheck}
              title="Belum ada catatan uang pribadi"
              description="Mulai catat gaji/prive dari usaha dan pengeluaran pribadi agar keuangan toko tidak tercampur."
              actionLabel="Catat Uang Pribadi"
              actionIcon={Plus}
              onAction={() => openCreateDrawer('out')}
            />
          ) : (
            <DataTable columns={columns} data={visibleTransactions} keyField="id" />
          )}
        </Card>
      </div>

      {/* Drawer Form */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingTx ? 'Edit Catatan Uang Pribadi' : 'Catat Uang Pribadi'}
        subtitle="Catatan ini untuk keuangan pribadi Anda, dengan opsi sinkron Prive/Setor Modal ke kas usaha."
        footer={
          <div className="w-full flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="personal-tx-form" variant="primary" loading={submitting}>
              {editingTx ? 'Simpan Perubahan' : 'Simpan Catatan'}
            </Button>
          </div>
        }
      >
        <form id="personal-tx-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FAF7E8] border border-[#E6DFCE]">
            <button
              type="button"
              disabled={Boolean(editingTx?.linked_tx_id)}
              onClick={() => {
                setTxType('in');
                setCategory(PERSONAL_CATEGORIES.in[0]);
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                txType === 'in'
                  ? 'bg-[#A3D929] text-[#0F4C36] shadow-xs'
                  : 'text-stone-600 hover:text-[#0F4C36]'
              }`}
            >
              Pemasukan (+)
            </button>
            <button
              type="button"
              disabled={Boolean(editingTx?.linked_tx_id)}
              onClick={() => {
                setTxType('out');
                setCategory(PERSONAL_CATEGORIES.out[0]);
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                txType === 'out'
                  ? 'bg-[#D21624] text-white shadow-xs'
                  : 'text-stone-600 hover:text-[#0F4C36]'
              }`}
            >
              Pengeluaran (-)
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#18191D] mb-1.5">Kategori Pribadi</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
              required
            >
              {PERSONAL_CATEGORIES[txType].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#18191D] mb-1.5">Sumber Dana</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
            >
              {PERSONAL_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#18191D] mb-1.5">Nominal (Rp)</label>
              <input
                type="number"
                min="1"
                step="any"
                required
                disabled={Boolean(editingTx?.linked_tx_id)}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="50000"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4C36] disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#18191D] mb-1.5">Tanggal</label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>
          </div>

          {/* Optional Link to Business Wallet (Prive / Setor Modal) */}
          {isOwner && !editingTx && businessWallets.length > 0 && (
            <div className="rounded-xl border border-[#F06418]/25 bg-[#FFF8F3] p-3.5 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkToBusiness}
                  onChange={(e) => setLinkToBusiness(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#F06418] focus:ring-[#F06418]"
                />
                <span className="text-xs leading-relaxed text-[#18191D]">
                  <span className="font-bold inline-flex items-center gap-1">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-[#F06418]" />
                    {txType === 'in'
                      ? 'Hubungkan: Tarik Prive dari Dompet Usaha'
                      : 'Hubungkan: Setor Modal ke Dompet Usaha'}
                  </span>
                  <span className="block text-[11px] text-slate-600 mt-0.5">
                    {txType === 'in'
                      ? 'Saldo dompet usaha akan berkurang dan tercatat di Kas Keluar toko.'
                      : 'Saldo dompet usaha akan bertambah dan tercatat di Kas Masuk toko.'}
                  </span>
                </span>
              </label>

              {linkToBusiness && (
                <div>
                  <label className="block text-[11px] font-bold text-[#0F4C36] mb-1">
                    Pilih Dompet Usaha
                  </label>
                  <select
                    value={businessWalletId}
                    onChange={(e) => setBusinessWalletId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white focus:outline-none focus:border-[#0F4C36]"
                    required
                  >
                    {businessWallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatIDR(w.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {editingTx?.linked_tx_id && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[11px] text-amber-900">
              Catatan ini terhubung dengan transaksi kas usaha. Untuk mengubah nominal atau tipe, hapus catatan ini lalu buat ulang.
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#18191D] mb-1.5">
              Keterangan (Opsional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Belanja bulanan keluarga, makan siang, dll."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4C36]"
            />
          </div>
        </form>
      </Drawer>
    </AppShell>
  );
}
