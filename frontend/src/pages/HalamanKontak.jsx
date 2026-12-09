import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage } from '../lib/klienApi';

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

  useEffect(() => {
    const handleSync = () => loadContacts();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadContacts();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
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
    if (submitting) return;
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
            className="font-semibold text-sm text-slate-900 hover:text-[#F06418] text-left cursor-pointer"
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
            Number(c.total_receivable) > 0 ? 'text-[#F06418]' : 'text-slate-400'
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
      subtitle="Simpan daftar pelanggan dan supplier agar pencatatan kasbon dan penagihan WhatsApp lebih cepat."
      actions={
        <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
          Tambah Kontak
        </Button>
      }
    >
      {/* Hero Summary: Lime Pattern Card (6 cols) + Open Borderless Totals (6 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-6 shadow-[0_16px_38px_-14px_rgba(163,217,41,0.45)] overflow-hidden flex flex-col justify-between gap-4">
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-30">
            <defs>
              <pattern
                id="contactBasketweave"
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
            <rect width="100%" height="100%" fill="url(#contactBasketweave)" />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
          />

          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F4C36]/75 block">
                Direktori Relasi Usaha
              </span>
              <p className="text-3xl sm:text-4xl font-extrabold text-[#0F4C36] tabular-nums tracking-tight mt-1">
                {contacts.length} Kontak
              </p>
            </div>
            <span className="w-10 h-10 rounded-2xl bg-[#0F4C36]/10 border border-[#0F4C36]/15 flex items-center justify-center shrink-0">
              <Contact2 className="w-5 h-5 text-[#0F4C36]" />
            </span>
          </div>

          <div className="relative z-10 flex items-center gap-4 pt-2 border-t border-[#0F4C36]/15 text-xs font-bold text-[#0F4C36]">
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> {kpi.customers} Pelanggan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" /> {kpi.suppliers} Supplier
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col justify-center px-1">
          <div className="divide-y divide-[#E6DFCE]">
            <div className="py-3.5 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[#0F4C36] block">
                  Piutang dari Kontak
                </span>
                <span className="text-[11px] text-stone-500">Total tagihan pelanggan aktif</span>
              </div>
              <span className="text-base sm:text-lg font-extrabold text-emerald-700 tabular-nums">
                {formatIDR(kpi.totalRec)}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[#0F4C36] block">
                  Hutang ke Kontak
                </span>
                <span className="text-[11px] text-stone-500">Total kewajiban ke supplier</span>
              </div>
              <span className="text-base sm:text-lg font-extrabold text-[#D21624] tabular-nums">
                {formatIDR(kpi.totalPay)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Open Type Tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1">
          {[
            { val: '', label: 'Semua' },
            { val: 'customer', label: 'Pelanggan' },
            { val: 'supplier', label: 'Supplier' },
          ].map((tab) => {
            const isSelected = typeFilter === tab.val;
            return (
              <button
                key={tab.val || 'all'}
                type="button"
                onClick={() => setTypeFilter(tab.val)}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected ? 'text-[#0F4C36] font-bold' : 'text-stone-600 hover:text-[#0F4C36]'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="contactTypeTab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#A3D929] shadow-xs"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, WA, atau alamat..."
            className="w-full rounded-full border border-[#E6DFCE] bg-white pl-9 pr-3.5 py-1.5 text-xs text-[#0F4C36] placeholder:text-stone-400 focus:outline-none focus:border-[#0F4C36]"
          />
        </div>
      </div>

      {/* Desktop DataTable */}
      <Card padding="p-0" className="hidden md:block overflow-hidden">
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
            />
          }
        />
      </Card>

      {/* Mobile Clean Feed List */}
      <div className="md:hidden">
        {loading ? (
          <Card className="py-12 text-center text-xs text-stone-500">Memuat data kontak...</Card>
        ) : !visibleContacts.length ? (
          <Card padding="p-2">
            <EmptyState
              icon={Contact2}
              title="Belum ada kontak"
              description="Simpan nama dan nomor WhatsApp pelanggan maupun supplier."
              actionLabel="Tambah Kontak"
              actionIcon={Plus}
              onAction={openCreate}
            />
          </Card>
        ) : (
          <div className="rounded-2xl bg-white border border-[#E6DFCE] divide-y divide-[#EFEAD8] overflow-hidden">
            {visibleContacts.map((c) => {
              const meta = TYPE_META[c.type] || TYPE_META.customer;
              const wa = waDirectUrl(c.phone);
              return (
                <div
                  key={c.id}
                  onClick={() => navigate(`/contacts/${c.id}`)}
                  className="p-4 flex items-center justify-between gap-3 active:bg-[#FAF7E8]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-[#0F4C36] truncate">{c.name}</p>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <p className="text-[11px] text-stone-500 truncate mt-0.5">
                      {c.phone || c.address || 'Tidak ada catatan'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {wa && (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    )}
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
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jenis Relasi
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#F06418]"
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
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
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
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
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
