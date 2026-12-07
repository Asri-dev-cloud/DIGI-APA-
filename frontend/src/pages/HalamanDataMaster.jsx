import { useEffect, useState, useCallback, useMemo } from 'react';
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
import { api, getApiErrorMessage } from '../lib/klienApi';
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
              <p className="font-bold text-[#111111] text-sm truncate">{cat.name}</p>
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
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-[#EFE8DE] hover:bg-[#E4DACB] border border-[#D7CEC0] transition-colors cursor-pointer"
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
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] hover:bg-black text-white text-xs font-bold px-4 py-2 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#1664B0]" />
            <span>Tambah Kategori</span>
          </button>
        )
      }
    >
      <div className="space-y-5">
        {/* Top KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Card variant="dark" padding="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1664B0]">
                  Total Kategori
                </p>
                <p className="text-2xl font-bold text-white mt-1 tabular-nums">{stats.total}</p>
                <p className="text-[11px] text-slate-300 mt-1">Siap dipakai transaksi</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#1664B0] text-[#EFE8DE] flex items-center justify-center shrink-0">
                <Tags className="w-4 h-4" />
              </div>
            </div>
          </Card>

          <Card padding="p-4" className="bg-[#EFE8DE]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Pemasukan
                </p>
                <p className="text-2xl font-bold text-[#111111] mt-1 tabular-nums">
                  {stats.incomeCount}
                </p>
                <p className="text-[11px] text-emerald-700 font-medium mt-1">Pos uang masuk</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
          </Card>

          <Card padding="p-4" className="bg-[#EFE8DE]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Pengeluaran
                </p>
                <p className="text-2xl font-bold text-[#111111] mt-1 tabular-nums">
                  {stats.expenseCount}
                </p>
                <p className="text-[11px] text-rose-700 font-medium mt-1">Pos biaya & belanja</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <TrendingDown className="w-4 h-4" />
              </div>
            </div>
          </Card>

          <Card padding="p-4" className="bg-[#EFE8DE]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Kustom Toko
                </p>
                <p className="text-2xl font-bold text-[#111111] mt-1 tabular-nums">
                  {stats.customCount}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Dibuat khusus oleh Anda</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#D0E2F5] text-[#D21624] flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
            </div>
          </Card>
        </div>

        {/* Main Table Card */}
        <Card padding="p-0" className="overflow-hidden">
          <div className="p-5 pb-4 border-b border-[#D7CEC0] bg-[#EFE8DE]/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Type Filter Pills */}
              <div className="inline-flex items-center gap-1 bg-white border border-[#D7CEC0] rounded-full p-1 text-xs font-semibold">
                {[
                  { val: '', label: `Semua (${stats.total})` },
                  { val: 'in', label: `Pemasukan (${stats.incomeCount})` },
                  { val: 'out', label: `Pengeluaran (${stats.expenseCount})` },
                ].map((tab) => (
                  <button
                    key={tab.val}
                    type="button"
                    onClick={() => setTypeFilter(tab.val)}
                    className={`px-3 py-1 rounded-full cursor-pointer transition-colors whitespace-nowrap ${
                      typeFilter === tab.val
                        ? 'bg-[#111111] text-white shadow-sm'
                        : 'text-slate-600 hover:text-[#111111] hover:bg-[#E4DACB]/70'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Source Filter */}
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                aria-label="Filter sumber kategori"
                className="rounded-full border border-[#D7CEC0] bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#D21624] cursor-pointer"
              >
                <option value="">Semua Sumber</option>
                <option value="default">Bawaan Sistem</option>
                <option value="custom">Kustom Toko</option>
              </select>
            </div>

            {/* Search */}
            <div className="relative w-full lg:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama kategori..."
                className="w-full rounded-full border border-[#D7CEC0] bg-white pl-9 pr-3.5 py-1.5 text-xs text-[#111111] placeholder:text-slate-400 focus:outline-none focus:border-[#D21624] transition-colors"
              />
            </div>
          </div>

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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jenis Arus Kas
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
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
