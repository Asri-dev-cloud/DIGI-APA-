import { useEffect, useState, useCallback } from 'react';
import { Users, History, UserPlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/AppShell';
import { Card, CardHeader, Button, Badge, Modal, DataTable, EmptyState } from '../components/ui';
import { api, getApiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function TeamAuditPage() {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('staff');

  const loadAll = useCallback(async () => {
    setLoading(true);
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
      setModalOpen(false);
      loadAll();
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
      loadAll();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const logColumns = [
    {
      key: 'created_at',
      header: 'Waktu',
      render: (log) => (
        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {new Date(log.created_at).toLocaleString('id-ID')}
        </span>
      ),
    },
    {
      key: 'actor_name',
      header: 'Pengguna',
      render: (log) => (
        <div>
          <p className="text-xs font-semibold text-slate-900">{log.actor_name}</p>
          <p className="text-[11px] text-slate-500 uppercase">{log.actor_role}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Aktivitas',
      render: (log) => (
        <div>
          <Badge tone="orange">{log.action}</Badge>
          {log.details && (
            <p className="text-[11px] text-slate-500 mt-1 max-w-xs truncate">
              {typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}
            </p>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell
      title="Manajemen Tim & Audit Log"
      subtitle="Kelola akses kasir/staf dan pantau seluruh riwayat aktivitas penting secara transparan."
      actions={
        <Button variant="primary" size="md" icon={UserPlus} onClick={() => setModalOpen(true)}>
          Tambah Anggota Tim
        </Button>
      }
    >
      {loading ? (
        <Card className="py-14 flex items-center justify-center gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          <span className="text-sm font-medium text-slate-600">Memuat data tim & audit log...</span>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Team Members (5 cols) */}
          <Card className="lg:col-span-5 space-y-4">
            <CardHeader
              title="Daftar Anggota Tim"
              subtitle="Owner memiliki akses penuh; Staff fokus mencatat transaksi harian."
              action={<Users className="w-4 h-4 text-orange-500" />}
            />

            <div className="space-y-2.5">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-slate-50/70 border border-slate-200/70 p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">{m.name}</p>
                      <Badge tone={m.role === 'owner' ? 'emerald' : 'blue'}>
                        {m.role === 'owner' ? 'Pemilik' : 'Staf'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{m.email}</p>
                  </div>
                  {m.id !== user?.id && (
                    <button
                      type="button"
                      onClick={() => handleToggleActive(m)}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                        m.is_active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {m.is_active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {/* Audit Logs (7 cols) */}
          <Card className="lg:col-span-7" padding="p-0">
            <div className="p-5 pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Audit Log Aktivitas</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rekaman perubahan data keuangan yang terjadi di toko Anda.
                </p>
              </div>
              <History className="w-4 h-4 text-orange-500" />
            </div>

            <DataTable
              columns={logColumns}
              data={logs}
              emptyState={
                <EmptyState
                  icon={History}
                  title="Belum ada catatan audit"
                  description="Setiap aktivitas tambah, ubah, atau hapus data akan terekam otomatis di sini."
                />
              }
            />
          </Card>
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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500"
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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500"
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
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Peran</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-orange-500"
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
