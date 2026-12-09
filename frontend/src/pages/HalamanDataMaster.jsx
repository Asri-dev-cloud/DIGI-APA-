import { useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Tags,
  Plus,
  Trash2,
  Pencil,
  Search,
  TrendingUp,
  TrendingDown,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import {
  Card,
  Button,
  Badge,
  Modal,
  DataTable,
  EmptyState,
} from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

export default function MasterDataPage() {
  const { isOwner } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [type, setType] = useState('out');
  const [submitting, setSubmitting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/categories');
      setCategories(data.categories || []);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    const handleSync = () => loadCategories();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadCategories();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType('out');
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setName(cat.name);
    setType(cat.type);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (editing) {
        const { data } = await api.put(`/categories/${editing.id}`, { name, type });
        toast.success(data.message);
      } else {
        const { data } = await api.post('/categories', { name, type });
        toast.success(data.message);
      }
      setModalOpen(false);
      loadCategories();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cat) => {
    try {
      const { data } = await api.delete(`/categories/${cat.id}`);
      toast.success(data.message);
      loadCategories();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const stats = useMemo(() => {
    const total = categories.length;
    const incomeCount = categories.filter((c) => c.type === 'in').length;
    const expenseCount = categories.filter((c) => c.type === 'out').length;
    const customCount = categories.filter((c) => !c.is_default).length;
    return { total, incomeCount, expenseCount, customCount };
  }, [categories]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      if (typeFilter && c.type !== typeFilter) return false;
      if (sourceFilter === 'default' && !c.is_default) return false;
      if (sourceFilter === 'custom' && c.is_default) return false;
      if (q && !String(c.name || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [categories, typeFilter, sourceFilter, search]);

  const columns = [
    {
      key: 'name',
      header: 'Kategori',
      render: (cat) => {
        const isIncome = cat.type === 'in';
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                isIncome
                  ? 'bg-emerald-50 border-emerald-200/80 text-emerald-600'
                  : 'bg-rose-50 border-rose-200/80 text-rose-600'
              }`}
            >
              {isIncome ? (
                <ArrowDownLeft className="w-4 h-4" />
              ) : (
                <ArrowUpRight className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-[#18191D] text-sm truncate">{cat.name}</p>
              <p className="text-[11px] text-slate-500 truncate">
                {isIncome
                  ? 'Digunakan pada pencatatan kas masuk & laporan omzet'
                  : 'Digunakan pada pencatatan kas keluar & rincian biaya'}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'type',
      header: 'Jenis Arus Kas',
      render: (cat) => (
        <Badge tone={cat.type === 'in' ? 'emerald' : 'rose'} dot>
          {cat.type === 'in' ? 'Pemasukan' : 'Pengeluaran'}
        </Badge>
      ),
    },
    {
      key: 'is_default',
      header: 'Sumber',
      render: (cat) => (
        <Badge tone={cat.is_default ? 'slate' : 'orange'}>
          {cat.is_default ? 'Bawaan Sistem' : 'Kustom Toko'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: isOwner ? 'Aksi' : '',
      align: 'right',
      render: (cat) =>
        isOwner ? (
          <div className="inline-flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => openEdit(cat)}
              title="Ubah Kategori"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E5E7EB] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-[#D21624]" />
              <span className="hidden sm:inline">Ubah</span>
            </button>
            <button
              type="button"
              onClick={() => handleDelete(cat)}
              title="Hapus Kategori"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50/70 hover:bg-rose-100 border border-rose-200/80 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Hapus</span>
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <AppShell
      title="Kategori Kas"
      subtitle="Kelompokkan setiap uang masuk dan uang keluar agar grafik laporan lebih mudah dibaca."
      actions={
        isOwner && (
          <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
            Tambah Kategori
          </Button>
        )
      }
    >
      <div className="space-y-5">
        {/* Unified Lime Basketweave Hero Card (Replaces 4 KPI boxes) */}
        <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-6 shadow-[0_16px_38px_-14px_rgba(163,217,41,0.45)] overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-30">
            <defs>
              <pattern
                id="catBasketweave"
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
            <rect width="100%" height="100%" fill="url(#catBasketweave)" />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
          />

          <div className="relative z-10">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F4C36]/75 block">
              Total Kategori Aktif
            </span>
            <p className="text-3xl sm:text-4xl font-extrabold text-[#0F4C36] tabular-nums mt-1">
              {stats.total} Kategori
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 text-xs font-bold text-[#0F4C36]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> {stats.incomeCount} Pemasukan
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1.5">
              <TrendingDown className="w-3.5 h-3.5" /> {stats.expenseCount} Pengeluaran
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C36]/10 px-3 py-1.5">
              <Layers className="w-3.5 h-3.5" /> {stats.customCount} Kustom
            </span>
          </div>
        </div>

        {/* Open Filter Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden">
              {[
                { val: '', label: `Semua (${stats.total})` },
                { val: 'in', label: `Pemasukan (${stats.incomeCount})` },
                { val: 'out', label: `Pengeluaran (${stats.expenseCount})` },
              ].map((tab) => {
                const isSelected = typeFilter === tab.val;
                return (
                  <button
                    key={tab.val || 'all'}
                    type="button"
                    onClick={() => setTypeFilter(tab.val)}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      isSelected ? 'text-[#0F4C36] font-bold' : 'text-stone-600 hover:text-[#0F4C36]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="catTypeTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#A3D929] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              aria-label="Filter sumber kategori"
              className="rounded-full border border-[#E6DFCE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36] cursor-pointer"
            >
              <option value="">Semua Sumber</option>
              <option value="default">Bawaan Sistem</option>
              <option value="custom">Kustom Toko</option>
            </select>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama kategori..."
              className="w-full rounded-full border border-[#E6DFCE] bg-white pl-9 pr-3.5 py-1.5 text-xs text-[#0F4C36] placeholder:text-stone-400 focus:outline-none focus:border-[#0F4C36] transition-colors"
            />
          </div>
        </div>

        {/* Main Table */}
        <Card padding="p-0" className="overflow-hidden">
          <DataTable
            columns={columns}
            data={visible}
            loading={loading}
            loadingText="Memuat daftar kategori..."
            emptyState={
              <EmptyState
                icon={Tags}
                title={
                  search || typeFilter || sourceFilter
                    ? 'Tidak ada kategori yang cocok'
                    : 'Belum ada kategori kas'
                }
                description={
                  search || typeFilter || sourceFilter
                    ? 'Coba ubah kata kunci pencarian atau filter yang dipilih.'
                    : 'Buat kategori seperti Penjualan Produk, Bahan Baku, atau Biaya Listrik agar laporan keuangan Anda rapi.'
                }
                actionLabel={
                  !search && !typeFilter && !sourceFilter && isOwner
                    ? 'Tambah Kategori Pertama'
                    : undefined
                }
                actionIcon={Plus}
                onAction={isOwner ? openCreate : undefined}
              />
            }
          />
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Ubah Kategori Kas' : 'Tambah Kategori Kas Baru'}
        subtitle="Kategori ini akan muncul pada pilihan saat mencatat kas masuk atau keluar."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Kategori
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Biaya Ongkir / Promosi Iklan"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418] focus:ring-2 focus:ring-[#F06418]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jenis Arus Kas
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#F06418] focus:ring-2 focus:ring-[#F06418]/15"
            >
              <option value="in">Pemasukan</option>
              <option value="out">Pengeluaran</option>
            </select>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {editing ? 'Simpan Perubahan' : 'Simpan Kategori'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
