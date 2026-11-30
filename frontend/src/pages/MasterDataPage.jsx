import { useEffect, useState, useCallback, useMemo } from 'react';
import { Tags, Plus, Trash2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/AppShell';
import {
  Card,
  Button,
  Badge,
  Modal,
  DataTable,
  ActionMenu,
  EmptyState,
} from '../components/ui';
import { api, getApiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function MasterDataPage() {
  const { isOwner } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');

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

  const handleDelete = async (id) => {
    try {
      const { data } = await api.delete(`/categories/${id}`);
      toast.success(data.message);
      loadCategories();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const visible = useMemo(() => {
    if (!typeFilter) return categories;
    return categories.filter((c) => c.type === typeFilter);
  }, [categories, typeFilter]);

  const columns = [
    {
      key: 'name',
      header: 'Nama Kategori',
      render: (cat) => <span className="font-semibold text-slate-900 text-sm">{cat.name}</span>,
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
      header: '',
      align: 'right',
      render: (cat) =>
        isOwner ? (
          <ActionMenu
            items={[
              {
                label: 'Ubah Kategori',
                icon: Pencil,
                onClick: () => openEdit(cat),
              },
              {
                label: 'Hapus Kategori',
                icon: Trash2,
                danger: true,
                onClick: () => handleDelete(cat.id),
              },
            ]}
          />
        ) : null,
    },
  ];

  return (
    <AppShell
      title="Kategori Kas"
      subtitle="Kelompokkan setiap uang masuk dan uang keluar agar grafik laporan lebih mudah dibaca."
      actions={
        isOwner && (
          <Button variant="primary" size="md" icon={Plus} onClick={openCreate}>
            Tambah Kategori
          </Button>
        )
      }
    >
      <Card padding="p-0">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {[
              { val: '', label: `Semua (${categories.length})` },
              { val: 'in', label: 'Pemasukan' },
              { val: 'out', label: 'Pengeluaran' },
            ].map((tab) => (
              <button
                key={tab.val}
                type="button"
                onClick={() => setTypeFilter(tab.val)}
                className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                  typeFilter === tab.val
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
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
              title="Belum ada kategori kas"
              description="Buat kategori seperti Penjualan Produk, Bahan Baku, atau Biaya Listrik agar laporan keuangan Anda rapi."
              actionLabel={isOwner ? 'Tambah Kategori Pertama' : undefined}
              actionIcon={Plus}
              onAction={isOwner ? openCreate : undefined}
            />
          }
        />
      </Card>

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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jenis Arus Kas
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-orange-500"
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
