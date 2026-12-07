import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Contact2,
  Plus,
  Search,
  MessageCircle,
  Pencil,
  Trash2,
  Eye,
  Users,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import {
  Card,
  Button,
  Badge,
  Drawer,
  DataTable,
  ActionMenu,
  EmptyState,
} from '../components/ui/indeks';
import { api, formatIDR, getApiErrorMessage } from '../lib/klienApi';

const TYPE_META = {
  customer: { label: 'Pelanggan', tone: 'blue' },
  supplier: { label: 'Supplier', tone: 'orange' },
  both: { label: 'Pelanggan & Supplier', tone: 'emerald' },
};

function waDirectUrl(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export default function ContactsPage() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);

  const [typeFilter, setTypeFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Drawer create/edit
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [type, setType] = useState('customer');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/contacts');
      setContacts(data.contacts || []);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat data kontak.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType('customer');
    setPhone('');
    setEmail('');
    setAddress('');
    setNotes('');
    setDrawerOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setName(c.name || '');
    setType(c.type || 'customer');
    setPhone(c.phone || '');
    setEmail(c.email || '');
    setAddress(c.address || '');
    setNotes(c.notes || '');
    setDrawerOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { name, type, phone, email, address, notes };
      if (editing) {
        const { data } = await api.put(`/contacts/${editing.id}`, payload);
        toast.success(data.message);
      } else {
        const { data } = await api.post('/contacts', payload);
        toast.success(data.message);
      }
      setDrawerOpen(false);
      loadContacts();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const { data } = await api.delete(`/contacts/${id}`);
      toast.success(data.message);
      loadContacts();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleSeedDemo = async () => {
    setSeedingDemo(true);
    try {
      const { data } = await api.post('/store/seed-demo');
      toast.success(data.message);
      loadContacts();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSeedingDemo(false);
    }
  };

  const visibleContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      if (typeFilter && c.type !== typeFilter && c.type !== 'both') return false;
      if (
        q &&
        !String(c.name || '').toLowerCase().includes(q) &&
        !String(c.phone || '').toLowerCase().includes(q) &&
        !String(c.address || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [contacts, typeFilter, searchQuery]);

  const kpi = useMemo(() => {
    const customers = contacts.filter((c) => c.type === 'customer' || c.type === 'both').length;
    const suppliers = contacts.filter((c) => c.type === 'supplier' || c.type === 'both').length;
    const totalRec = contacts.reduce((a, c) => a + Number(c.total_receivable || 0), 0);
    const totalPay = contacts.reduce((a, c) => a + Number(c.total_payable || 0), 0);
    return { customers, suppliers, totalRec, totalPay };
  }, [contacts]);

  const columns = [
    {
      key: 'name',
      header: 'Nama Kontak',
      render: (c) => (
        <div className="min-w-[160px]">
          <button
            type="button"
            onClick={() => navigate(`/contacts/${c.id}`)}
            className="font-semibold text-sm text-slate-900 hover:text-[#1664B0] text-left cursor-pointer"
          >
            {c.name}
          </button>
          <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[240px]">
            {c.address || c.notes || 'Tidak ada catatan'}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Relasi',
      render: (c) => {
        const meta = TYPE_META[c.type] || TYPE_META.customer;
        return <Badge tone={meta.tone}>{meta.label}</Badge>;
      },
    },
    {
      key: 'phone',
      header: 'WhatsApp / Telp',
      render: (c) => {
        const wa = waDirectUrl(c.phone);
        return c.phone ? (
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline tabular-nums"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{c.phone}</span>
          </a>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        );
      },
    },
    {
      key: 'total_receivable',
      header: 'Sisa Piutang',
      align: 'right',
      render: (c) => (
        <span
          className={`text-sm font-semibold tabular-nums ${
            Number(c.total_receivable) > 0 ? 'text-[#1664B0]' : 'text-slate-400'
          }`}
        >
          {formatIDR(c.total_receivable || 0)}
        </span>
      ),
    },
    {
      key: 'total_payable',
      header: 'Sisa Hutang',
      align: 'right',
      render: (c) => (
        <span
          className={`text-sm font-semibold tabular-nums ${
            Number(c.total_payable) > 0 ? 'text-rose-600' : 'text-slate-400'
          }`}
        >
          {formatIDR(c.total_payable || 0)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <ActionMenu
          items={[
            {
              label: 'Lihat Detail & Riwayat',
              icon: Eye,
              onClick: () => navigate(`/contacts/${c.id}`),
            },
            {
              label: 'Ubah Kontak',
              icon: Pencil,
              onClick: () => openEdit(c),
            },
            {
              label: 'Hapus Kontak',
              icon: Trash2,
              danger: true,
              onClick: () => handleDelete(c.id),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <AppShell
      title="Data Kontak (Pelanggan & Supplier)"
      subtitle="Simpan daftar pelanggan dan supplier agar pencatatan kasbon dan penagihan WhatsApp jauh lebih cepat."
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] hover:bg-black text-white text-xs font-bold px-4 py-2 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#1664B0]" />
          <span>Tambah Kontak</span>
        </button>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="dark">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1664B0]">
              Pelanggan Terdaftar
            </span>
            <Users className="w-4 h-4 text-[#1664B0]" />
          </div>
          <p className="text-2xl font-bold text-white tabular-nums mt-2">{kpi.customers}</p>
        </Card>
        <Card className="bg-[#EFE8DE]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Supplier Terdaftar
            </span>
            <Truck className="w-4 h-4 text-[#D21624]" />
          </div>
          <p className="text-2xl font-bold text-[#111111] tabular-nums mt-2">{kpi.suppliers}</p>
        </Card>
        <Card className="bg-[#EFE8DE]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Piutang dari Kontak
          </span>
          <p className="text-2xl font-bold text-emerald-600 tabular-nums mt-2">
            {formatIDR(kpi.totalRec)}
          </p>
        </Card>
        <Card className="bg-[#EFE8DE]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Hutang ke Kontak
          </span>
          <p className="text-2xl font-bold text-rose-600 tabular-nums mt-2">
            {formatIDR(kpi.totalPay)}
          </p>
        </Card>
      </div>

      {/* Table */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="p-4 border-b border-[#D7CEC0] bg-[#EFE8DE]/70 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full bg-white border border-[#D7CEC0] p-1 text-xs font-semibold">
            {[
              { val: '', label: 'Semua' },
              { val: 'customer', label: 'Pelanggan' },
              { val: 'supplier', label: 'Supplier' },
            ].map((tab) => (
              <button
                key={tab.val}
                type="button"
                onClick={() => setTypeFilter(tab.val)}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                  typeFilter === tab.val
                    ? 'bg-[#111111] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#111111]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, nomor WA, atau alamat..."
              className="w-full rounded-full border border-[#D7CEC0] bg-white pl-9 pr-3.5 py-2 text-xs text-[#111111] placeholder:text-slate-400 focus:outline-none focus:border-[#D21624]"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={visibleContacts}
          loading={loading}
          loadingText="Memuat data kontak..."
          onRowClick={(c) => navigate(`/contacts/${c.id}`)}
          emptyState={
            <EmptyState
              icon={Contact2}
              title="Belum ada kontak pelanggan atau supplier"
              description="Simpan nama dan nomor WhatsApp pelanggan maupun pemasok di sini supaya Anda tidak perlu mengetik ulang saat mencatat kasbon."
              actionLabel="Tambah Kontak Pertama"
              actionIcon={Plus}
              onAction={openCreate}
              onSeedDemo={handleSeedDemo}
              seedingDemo={seedingDemo}
            />
          }
        />
      </Card>

      {/* Drawer Create / Edit Contact */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? 'Edit Data Kontak' : 'Tambah Kontak Baru'}
        subtitle="Gunakan buku kontak ini untuk pelanggan setia, reseller, maupun supplier bahan baku."
      >
        <form id="contact-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Lengkap / Nama Usaha
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Ibu Sari / CV Tepung Nusantara"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jenis Relasi
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#1664B0]"
            >
              <option value="customer">Pelanggan</option>
              <option value="supplier">Supplier / Pemasok</option>
              <option value="both">Keduanya (Pelanggan & Supplier)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nomor WhatsApp
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081234567890"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email (Opsional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kontak@usaha.id"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Alamat (Opsional)
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Alamat pengiriman atau lokasi toko"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan (Opsional)
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Pesanan rutin setiap Jumat"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0]"
            />
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
            Batal
          </Button>
          <Button type="submit" form="contact-form" variant="primary" loading={submitting}>
            {editing ? 'Simpan Perubahan' : 'Simpan Kontak'}
          </Button>
        </div>
      </Drawer>
    </AppShell>
  );
}
