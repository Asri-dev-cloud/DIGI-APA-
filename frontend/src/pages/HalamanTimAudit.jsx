import { useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  History,
  UserPlus,
  Loader2,
  ShieldCheck,
  UserCheck,
  Search,
  RefreshCw,
  Crown,
  Briefcase,
  Lock,
  Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import { Card, Button, Badge, Modal, DataTable, EmptyState } from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

const AUDIT_ACTION_META = {
  STORE_REGISTERED: { label: 'Toko Didaftarkan', tone: 'emerald', group: 'store' },
  STORE_UPDATED: { label: 'Profil Toko Diperbarui', tone: 'orange', group: 'store' },
  DEMO_DATA_SEEDED: { label: 'Data Contoh Diisi', tone: 'blue', group: 'store' },
  TEAM_MEMBER_ADDED: { label: 'Anggota Tim Ditambahkan', tone: 'emerald', group: 'team' },
  TEAM_MEMBER_UPDATED: { label: 'Akses Anggota Diubah', tone: 'orange', group: 'team' },
  TRANSACTION_CREATED: { label: 'Transaksi Dicatat', tone: 'emerald', group: 'finance' },
  TRANSACTION_UPDATED: { label: 'Transaksi Diperbarui', tone: 'orange', group: 'finance' },
  TRANSACTION_DELETED: { label: 'Transaksi Dihapus', tone: 'rose', group: 'finance' },
  WALLET_CREATED: { label: 'Dompet Ditambahkan', tone: 'emerald', group: 'finance' },
  WALLET_UPDATED: { label: 'Dompet Diperbarui', tone: 'orange', group: 'finance' },
  WALLET_DELETED: { label: 'Dompet Dihapus', tone: 'rose', group: 'finance' },
  WALLET_TRANSFER: { label: 'Transfer Antar Dompet', tone: 'blue', group: 'finance' },
  CATEGORY_CREATED: { label: 'Kategori Ditambahkan', tone: 'emerald', group: 'store' },
  CATEGORY_UPDATED: { label: 'Kategori Diperbarui', tone: 'orange', group: 'store' },
  CATEGORY_DELETED: { label: 'Kategori Dihapus', tone: 'rose', group: 'store' },
  CONTACT_CREATED: { label: 'Kontak Ditambahkan', tone: 'emerald', group: 'store' },
  DEBT_CREATED: { label: 'Hutang/Piutang Dicatat', tone: 'orange', group: 'finance' },
  DEBT_PAYMENT_RECORDED: { label: 'Pembayaran Hutang/Piutang', tone: 'emerald', group: 'finance' },
  DEBT_DELETED: { label: 'Hutang/Piutang Dihapus', tone: 'rose', group: 'finance' },
  BUDGET_UPSERTED: { label: 'Anggaran Diatur', tone: 'blue', group: 'finance' },
  BILL_CREATED: { label: 'Tagihan Rutin Ditambahkan', tone: 'orange', group: 'finance' },
};

const ROLE_LABELS = {
  owner: 'Pemilik',
  staff: 'Staf',
};

const LOG_FILTER_TABS = [
  { value: 'all', label: 'Semua' },
  { value: 'finance', label: 'Keuangan' },
  { value: 'team', label: 'Tim' },
  { value: 'store', label: 'Toko' },
];

function getInitials(name) {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatDateTimeParts(isoString) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return { date: '-', time: '' };
  const date = d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const time = d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return { date, time };
}

function parseDetails(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function formatRupiah(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

function formatAuditDetails(rawDetails) {
  const d = parseDetails(rawDetails);
  if (!d) return '';
  if (typeof d === 'string') return d;

  const parts = [];
  if (d.note) parts.push(d.note);
  if (d.storeName) parts.push(`Toko: ${d.storeName}`);
  if (d.name) parts.push(`Nama: ${d.name}`);
  if (d.title) parts.push(d.title);
  if (d.description) parts.push(d.description);
  if (d.role) parts.push(`Peran: ${ROLE_LABELS[d.role] || d.role}`);
  if (typeof d.isActive === 'boolean') {
    parts.push(`Status: ${d.isActive ? 'Aktif' : 'Nonaktif'}`);
  }
  if (d.amount !== undefined) {
    const formatted = formatRupiah(d.amount);
    if (formatted) parts.push(`Nominal: ${formatted}`);
  }
  if (d.hasNewLogo) parts.push('Logo baru diunggah');

  if (parts.length > 0) return parts.join(' • ');
  return Object.entries(d)
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(' • ');
}

export default function TeamAuditPage() {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [memberSearch, setMemberSearch] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [logGroup, setLogGroup] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('staff');

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const [mRes, lRes] = await Promise.all([
        api.get('/team'),
        api.get('/team/audit-logs'),
      ]);
      setMembers(mRes.data.members || []);
      setLogs(lRes.data.logs || []);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat tim & audit log.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const handleSync = () => loadAll({ silent: true });
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadAll({ silent: true });
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadAll]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/team', { name, email, password, role });
      toast.success(data.message);
      setName('');
      setEmail('');
      setPassword('');
      setRole('staff');
      setModalOpen(false);
      loadAll({ silent: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (member) => {
    try {
      await api.patch(`/team/${member.id}`, { isActive: !member.is_active });
      toast.success('Status akses anggota diperbarui.');
      loadAll({ silent: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const stats = useMemo(() => {
    const totalMembers = members.length;
    const activeMembers = members.filter((m) => m.is_active).length;
    const ownerCount = members.filter((m) => m.role === 'owner').length;
    const staffCount = members.filter((m) => m.role !== 'owner').length;

    const todayStr = new Date().toDateString();
    const todayLogs = logs.filter((l) => new Date(l.created_at).toDateString() === todayStr).length;

    return {
      totalMembers,
      activeMembers,
      ownerCount,
      staffCount,
      totalLogs: logs.length,
      todayLogs,
    };
  }, [members, logs]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        String(m.name || '').toLowerCase().includes(q) ||
        String(m.email || '').toLowerCase().includes(q)
    );
  }, [members, memberSearch]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((log) => {
      const meta = AUDIT_ACTION_META[log.action] || { label: log.action, group: 'store' };
      if (logGroup !== 'all' && meta.group !== logGroup) return false;
      if (!q) return true;
      const detailText = formatAuditDetails(log.details);
      return (
        String(log.actor_name || '').toLowerCase().includes(q) ||
        String(meta.label || '').toLowerCase().includes(q) ||
        String(detailText || '').toLowerCase().includes(q)
      );
    });
  }, [logs, logSearch, logGroup]);

  const logColumns = [
    {
      key: 'created_at',
      header: 'Waktu',
      render: (log) => {
        const { date, time } = formatDateTimeParts(log.created_at);
        return (
          <div className="tabular-nums whitespace-nowrap">
            <p className="text-xs font-semibold text-slate-800">{date}</p>
            <p className="text-[11px] text-slate-400">{time} WIB</p>
          </div>
        );
      },
    },
    {
      key: 'actor_name',
      header: 'Pengguna',
      render: (log) => {
        const isOwnerRole = log.actor_role === 'owner';
        return (
          <div className="flex items-center gap-2.5 min-w-[130px]">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                isOwnerRole
                  ? 'bg-[#18191D] text-[#F06418]'
                  : 'bg-[#FDE0CC] text-[#D21624]'
              }`}
            >
              {getInitials(log.actor_name)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">{log.actor_name}</p>
              <p className="text-[11px] text-slate-500">
                {ROLE_LABELS[log.actor_role] || log.actor_role}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'action',
      header: 'Aktivitas & Detail',
      render: (log) => {
        const meta = AUDIT_ACTION_META[log.action] || { label: log.action, tone: 'orange' };
        const detailText = formatAuditDetails(log.details);
        return (
          <div className="space-y-1 max-w-sm">
            <Badge tone={meta.tone} dot>
              {meta.label}
            </Badge>
            {detailText && (
              <p className="text-xs text-slate-600 leading-relaxed line-clamp-2" title={detailText}>
                {detailText}
              </p>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <AppShell
      title="Manajemen Tim & Audit Log"
      subtitle="Kelola akses kasir/staf dan pantau seluruh riwayat aktivitas penting secara transparan."
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            disabled={refreshing || loading}
            onClick={() => loadAll({ silent: true })}
          >
            <span className="hidden sm:inline">Segarkan</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={UserPlus}
            onClick={() => setModalOpen(true)}
          >
            Tambah Anggota
          </Button>
        </div>
      }
    >
      {loading ? (
        <Card className="py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#0F4C36]" />
          <span className="text-sm font-medium text-stone-600">Memuat data tim & audit log...</span>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Unified Lime Basketweave Hero Card (Replaces 4 KPI boxes) */}
          <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-6 shadow-[0_16px_38px_-14px_rgba(163,217,41,0.45)] overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-30">
              <defs>
                <pattern
                  id="teamBasketweave"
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
              <rect width="100%" height="100%" fill="url(#teamBasketweave)" />
            </svg>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
            />

            <div className="relative z-10">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F4C36]/75 block">
                Tim & Keamanan Akses
              </span>
              <p className="text-3xl sm:text-4xl font-extrabold text-[#0F4C36] tabular-nums mt-1">
                {stats.totalMembers} Anggota
              </p>
              <p className="text-xs font-medium text-[#0F4C36]/80 mt-1">
                {stats.ownerCount} Pemilik • {stats.staffCount} Staf
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-2.5 text-xs font-bold text-[#0F4C36]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1.5">
                <UserCheck className="w-3.5 h-3.5" /> {stats.activeMembers} Aktif
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1.5">
                <Activity className="w-3.5 h-3.5" /> {stats.todayLogs} Hari Ini
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C36]/10 px-3 py-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> {stats.totalLogs} Total Log
              </span>
            </div>
          </div>

          {/* Main 2-Column Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Team Members (5 cols) */}
            <Card className="lg:col-span-5 overflow-hidden" padding="p-0">
              <div className="p-5 pb-3.5 border-b border-[#EFEAD8] space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#A3D929]/25 text-[#0F4C36] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-[#0F4C36] tracking-tight">
                        Anggota Tim
                      </h2>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FAF7E8] border border-[#E6DFCE] text-[#0F4C36] tabular-nums">
                        {members.length}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Kelola siapa saja yang dapat mengakses toko.
                    </p>
                  </div>
                </div>

                {members.length > 3 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Cari nama atau email anggota..."
                      className="w-full rounded-full border border-[#E6DFCE] bg-[#FAF7E8]/60 pl-8 pr-3 py-1.5 text-xs text-[#0F4C36] placeholder:text-stone-400 focus:outline-none focus:border-[#0F4C36] focus:bg-white transition-colors"
                    />
                  </div>
                )}
              </div>

              <div className="divide-y divide-[#EFEAD8]">
                {filteredMembers.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-xs font-medium text-stone-500">
                      Tidak ada anggota yang cocok dengan pencarian.
                    </p>
                  </div>
                ) : (
                  filteredMembers.map((m) => {
                    const isSelf = m.id === user?.id;
                    const isOwnerRole = m.role === 'owner';

                    return (
                      <div
                        key={m.id}
                        className="px-5 py-3.5 hover:bg-[#FAF7E8]/50 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                              isOwnerRole
                                ? 'bg-[#A3D929] text-[#0F4C36]'
                                : 'bg-[#FAF7E8] text-[#0F4C36] border border-[#E6DFCE]'
                            }`}
                          >
                            {getInitials(m.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-sm font-bold text-[#0F4C36] truncate">
                                {m.name}
                              </p>
                              {isSelf && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0F4C36] text-[#A3D929]">
                                  Anda
                                </span>
                              )}
                              <Badge tone={isOwnerRole ? 'emerald' : 'slate'}>
                                {isOwnerRole ? 'Pemilik' : 'Staf'}
                              </Badge>
                            </div>
                            <p className="text-xs text-stone-500 truncate mt-0.5">{m.email}</p>
                          </div>
                        </div>

                        {isSelf ? (
                          <span
                            title="Akun yang sedang Anda gunakan"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FAF7E8] text-stone-600 border border-[#E6DFCE] shrink-0"
                          >
                            <Lock className="w-3 h-3 text-stone-400" />
                            Aktif
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(m)}
                            title="Klik untuk mengubah status akses"
                            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full cursor-pointer transition-colors shrink-0 ${
                              m.is_active
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                m.is_active ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            {m.is_active ? 'Aktif' : 'Nonaktif'}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Role Guide Footer */}
              <div className="p-4 bg-[#FAF7E8]/60 border-t border-[#EFEAD8] space-y-2.5">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-[#0F4C36]">
                      <Crown className="w-3.5 h-3.5 text-[#0F4C36]" />
                      <span>Pemilik</span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">Akses penuh laporan & tim.</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-[#0F4C36]">
                      <Briefcase className="w-3.5 h-3.5 text-[#0F4C36]" />
                      <span>Staf / Kasir</span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">Catat kas & kasbon harian.</p>
                  </div>
                </div>

                {members.length <= 1 && (
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#0F4C36]/30 bg-white hover:bg-[#A3D929]/20 text-[#0F4C36] text-xs font-bold py-2.5 transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Undang Kasir Pertama Anda</span>
                  </button>
                )}
              </div>
            </Card>

            {/* Audit Logs (7 cols) */}
            <Card className="lg:col-span-7 overflow-hidden" padding="p-0">
              <div className="p-5 pb-4 border-b border-[#EFEAD8] space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#A3D929]/25 text-[#0F4C36] flex items-center justify-center shrink-0">
                    <History className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-[#0F4C36] tracking-tight">
                        Audit Log Aktivitas
                      </h2>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FAF7E8] border border-[#E6DFCE] text-[#0F4C36] tabular-nums">
                        {filteredLogs.length}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Rekaman perubahan data keuangan dan pengaturan di toko Anda.
                    </p>
                  </div>
                </div>

                {/* Search & Category Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                    {LOG_FILTER_TABS.map((tab) => {
                      const active = logGroup === tab.value;
                      return (
                        <button
                          key={tab.value}
                          type="button"
                          onClick={() => setLogGroup(tab.value)}
                          className={`relative px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            active ? 'text-[#0F4C36] font-bold' : 'text-stone-600 hover:text-[#0F4C36]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="auditLogTab"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-[#A3D929] shadow-xs"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative sm:w-56">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      placeholder="Cari pengguna / aktivitas..."
                      className="w-full rounded-full border border-[#E6DFCE] bg-white pl-8 pr-3 py-1.5 text-xs text-[#0F4C36] placeholder:text-stone-400 focus:outline-none focus:border-[#0F4C36] transition-colors"
                    />
                  </div>
                </div>
              </div>

              <DataTable
                columns={logColumns}
                data={filteredLogs}
                emptyState={
                  <EmptyState
                    icon={History}
                    title={
                      logSearch || logGroup !== 'all'
                        ? 'Tidak ada log yang sesuai filter'
                        : 'Belum ada catatan audit'
                    }
                    description={
                      logSearch || logGroup !== 'all'
                        ? 'Coba ubah kata kunci pencarian atau pilih kategori aktivitas lainnya.'
                        : 'Setiap aktivitas tambah, ubah, atau hapus data akan terekam otomatis di sini.'
                    }
                  />
                }
              />
            </Card>
          </div>
        </div>
      )}

      {/* Modal Add Member */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Tambah Anggota Tim Baru"
        subtitle="Berikan akun khusus kepada kasir atau admin toko Anda."
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Lengkap
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Budi Kasir"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418] focus:ring-2 focus:ring-[#F06418]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Login</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="budi@tokoanda.com"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418] focus:ring-2 focus:ring-[#F06418]/15"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password (min. 8 karakter)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418] focus:ring-2 focus:ring-[#F06418]/15"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Peran</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#F06418] focus:ring-2 focus:ring-[#F06418]/15"
              >
                <option value="staff">Staff (Input Harian)</option>
                <option value="owner">Owner (Akses Penuh)</option>
              </select>
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Buat Akun Anggota
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
