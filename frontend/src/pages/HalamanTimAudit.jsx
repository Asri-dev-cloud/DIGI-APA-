import { useEffect, useState, useCallback, useMemo } from 'react';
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
import { api, getApiErrorMessage } from '../lib/klienApi';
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

  const handleAddMember = async (e) => {
    e.preventDefault();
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
                  ? 'bg-[#111111] text-[#1664B0]'
                  : 'bg-[#D0E2F5] text-[#D21624]'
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
          <button
            type="button"
            onClick={() => loadAll({ silent: true })}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/95 hover:bg-white text-[#111111] text-xs font-bold px-3.5 py-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            title="Muat ulang data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Segarkan</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] hover:bg-black text-white text-xs font-bold px-4 py-2 shadow-sm transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#1664B0]" />
            <span>Tambah Anggota Tim</span>
          </button>
        </div>
      }
    >
      {loading ? (
        <Card className="py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#D21624]" />
          <span className="text-sm font-medium text-slate-600">Memuat data tim & audit log...</span>
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Top KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card variant="dark" padding="p-4" className="relative overflow-hidden">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1664B0]">
                    Total Tim
                  </p>
                  <p className="text-2xl font-bold text-white mt-1 tabular-nums">
                    {stats.totalMembers}
                  </p>
                  <p className="text-[11px] text-slate-300 mt-1">
                    {stats.ownerCount} Pemilik • {stats.staffCount} Staf
                  </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-[#1664B0] text-[#EFE8DE] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
              </div>
            </Card>

            <Card padding="p-4" className="bg-[#EFE8DE]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Akun Aktif
                  </p>
                  <p className="text-2xl font-bold text-[#111111] mt-1 tabular-nums">
                    {stats.activeMembers}
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium mt-1">
                    Dapat masuk ke sistem
                  </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
              </div>
            </Card>

            <Card padding="p-4" className="bg-[#EFE8DE]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Aktivitas Hari Ini
                  </p>
                  <p className="text-2xl font-bold text-[#111111] mt-1 tabular-nums">
                    {stats.todayLogs}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Perubahan tercatat hari ini</p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-[#D0E2F5] text-[#D21624] flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
              </div>
            </Card>

            <Card padding="p-4" className="bg-[#EFE8DE]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Total Audit Log
                  </p>
                  <p className="text-2xl font-bold text-[#111111] mt-1 tabular-nums">
                    {stats.totalLogs}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Jejak riwayat transparan</p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-[#D21624] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>
            </Card>
          </div>

          {/* Main 2-Column Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Team Members (5 cols) */}
            <Card className="lg:col-span-5 space-y-4" padding="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E4EEF8] border border-[#1664B0]/25/70 text-[#D21624] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-[#111111] tracking-tight">
                        Daftar Anggota Tim
                      </h2>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#E4DACB] text-[#111111] tabular-nums">
                        {members.length}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Kelola siapa saja yang bisa mencatat atau mengubah data toko.
                    </p>
                  </div>
                </div>
              </div>

              {members.length > 3 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Cari nama atau email anggota..."
                    className="w-full rounded-xl border border-[#D7CEC0] bg-[#EFE8DE] pl-8 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#D21624] focus:bg-white transition-colors"
                  />
                </div>
              )}

              <div className="space-y-2.5">
                {filteredMembers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D7CEC0] bg-[#EFE8DE] py-8 text-center">
                    <p className="text-xs font-medium text-slate-500">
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
                        className="rounded-xl bg-[#EFE8DE] hover:bg-[#EFE8DE] border border-[#D7CEC0] p-3.5 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0 shadow-sm ${
                              isOwnerRole
                                ? 'bg-[#111111] text-[#1664B0] ring-2 ring-[#1664B0]/40'
                                : 'bg-white text-[#D21624] border border-[#D7CEC0]'
                            }`}
                          >
                            {getInitials(m.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-sm font-bold text-[#111111] truncate">
                                {m.name}
                              </p>
                              {isSelf && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1664B0]/25 text-[#EFE8DE]">
                                  Anda
                                </span>
                              )}
                              <Badge tone={isOwnerRole ? 'emerald' : 'blue'}>
                                {isOwnerRole ? 'Pemilik' : 'Staf'}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-500 truncate mt-0.5">{m.email}</p>
                          </div>
                        </div>

                        {isSelf ? (
                          <span
                            title="Akun yang sedang Anda gunakan"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white text-slate-600 border border-[#D7CEC0] shrink-0"
                          >
                            <Lock className="w-3 h-3 text-slate-400" />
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

              {/* Role Guide & Quick Invite */}
              <div className="rounded-xl bg-[#EFE8DE] border border-[#D7CEC0] p-3.5 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Panduan Hak Akses
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-white border border-[#D7CEC0]/80 p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-[#111111]">
                      <Crown className="w-3.5 h-3.5 text-[#1664B0]" />
                      <span>Pemilik (Owner)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Akses penuh laporan, profil toko, tim, dan seluruh audit log.
                    </p>
                  </div>
                  <div className="rounded-lg bg-white border border-[#D7CEC0]/80 p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-[#111111]">
                      <Briefcase className="w-3.5 h-3.5 text-[#D21624]" />
                      <span>Staf / Kasir</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Fokus mencatat transaksi kas harian, dompet, dan kasbon.
                    </p>
                  </div>
                </div>

                {members.length <= 1 && (
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="w-full mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D21624]/50 bg-[#E4EEF8]/60 hover:bg-[#E4EEF8] text-[#D21624] text-xs font-bold py-2.5 transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Undang Kasir atau Admin Pertama Anda</span>
                  </button>
                )}
              </div>
            </Card>

            {/* Audit Logs (7 cols) */}
            <Card className="lg:col-span-7 overflow-hidden" padding="p-0">
              <div className="p-5 pb-4 border-b border-[#D7CEC0] bg-[#EFE8DE]/60 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#E4EEF8] border border-[#1664B0]/25/70 text-[#D21624] flex items-center justify-center shrink-0">
                      <History className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-[#111111] tracking-tight">
                          Audit Log Aktivitas
                        </h2>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#E4DACB] text-[#111111] tabular-nums">
                          {filteredLogs.length}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Rekaman perubahan data keuangan dan pengaturan yang terjadi di toko Anda.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Search & Category Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1 bg-white border border-[#D7CEC0] rounded-full p-1 overflow-x-auto">
                    {LOG_FILTER_TABS.map((tab) => {
                      const active = logGroup === tab.value;
                      return (
                        <button
                          key={tab.value}
                          type="button"
                          onClick={() => setLogGroup(tab.value)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#111111] text-white shadow-sm'
                              : 'text-slate-600 hover:text-[#111111] hover:bg-[#E4DACB]/70'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      placeholder="Cari pengguna / aktivitas..."
                      className="w-full rounded-full border border-[#D7CEC0] bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#D21624] transition-colors"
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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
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
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Peran</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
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
