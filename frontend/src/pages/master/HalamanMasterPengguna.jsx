import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, ShieldCheck, Search, CheckCircle2, XCircle, X } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/klienApi';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../../components/FilterDropdown';
import MobileScrollHint from '../../components/MobileScrollHint';

const MODUL_OPTIONS = [
  { key: 'KAS', label: 'Kas & Keuangan' },
  { key: 'POS', label: 'POS Buruan Hade' },
  { key: 'BANK_SAMPAH', label: 'Bank Sampah' },
];

export default function HalamanMasterPengguna() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL'); // ALL | ADMIN | PENDAMPING_ADMIN | WARGA
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nama: '',
    username: '',
    email: '',
    no_hp: '',
    password: '',
    role: 'PENDAMPING_ADMIN',
    izin_modul: ['POS', 'BANK_SAMPAH'],
    status_aktif: true,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleModul = (mod) => {
    setForm((prev) => ({
      ...prev,
      izin_modul: prev.izin_modul.includes(mod)
        ? prev.izin_modul.filter((m) => m !== mod)
        : [...prev.izin_modul, mod],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (editId) {
        await api.put(`/users/${editId}`, form);
        toast.success('Akun pengurus diperbarui.');
      } else {
        await api.post('/users', form);
        toast.success('Akun pengurus baru berhasil dibuat.');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        String(u.nama || '').toLowerCase().includes(q) ||
        String(u.username || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, search]);

  const stats = useMemo(() => {
    const total = users.length;
    const pengurus = users.filter((u) => u.role === 'ADMIN' || u.role === 'PENDAMPING_ADMIN').length;
    const aktif = users.filter((u) => u.status_aktif).length;
    return { total, pengurus, aktif };
  }, [users]);

  return (
    <div className="space-y-5">
      {/* Hero Banner with Ginkgo Pattern */}
      <div className="rounded-3xl bg-[#A3D929] text-[#0F4C36] p-5 sm:p-6 shadow-sm relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
          style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F4C36]">
              Manajemen Pengurus &amp; Hak Akses
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Hanya Admin Utama yang dapat menambah dan mengatur izin modul Pendamping Admin.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditId(null);
              setForm({
                nama: '',
                username: '',
                email: '',
                no_hp: '',
                password: '',
                role: 'PENDAMPING_ADMIN',
                izin_modul: ['POS', 'BANK_SAMPAH'],
                status_aktif: true,
              });
              setShowModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors self-start lg:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pendamping Admin</span>
          </button>
        </div>
      </div>

      {/* Clean Open Stats Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#D6DFC8] px-1">
        <div className="pr-3">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Akun</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#0F4C36]">{stats.total}</p>
        </div>
        <div className="px-3 sm:px-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Admin &amp; Pendamping</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-emerald-700">{stats.pengurus}</p>
        </div>
        <div className="pl-3 sm:pl-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Akun Aktif</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#F06418]">{stats.aktif}</p>
        </div>
      </div>

      {/* Search & Pink FilterDropdown */}
      <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#577364] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, username, atau email..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-sm text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <FilterDropdown
              label="Filter"
              activeCount={roleFilter !== 'ALL' ? 1 : 0}
              align="right"
              onReset={() => setRoleFilter('ALL')}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                  Role Akun
                </p>
                <div className="flex flex-col gap-1.5">
                  {[
                    { id: 'ALL', label: 'Semua Role' },
                    { id: 'ADMIN', label: 'Admin Utama' },
                    { id: 'PENDAMPING_ADMIN', label: 'Pendamping Admin' },
                    { id: 'WARGA', label: 'Warga' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRoleFilter(r.id)}
                      className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        roleFilter === r.id
                          ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                          : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </FilterDropdown>
            <span className="text-xs font-semibold text-[#577364]">
              {roleFilter === 'ALL' ? 'Semua Role' : roleFilter}
            </span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E2E6D8] overflow-hidden shadow-xs">
        <MobileScrollHint />
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7E8] text-[11px] font-extrabold uppercase tracking-wider text-[#436152] border-b border-[#E2E6D8] whitespace-nowrap">
              <tr>
                <th className="px-4 py-3.5">Nama &amp; Username</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Izin Modul</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3EA]">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-4 py-10 text-center text-sm text-[#577364]">
                    Memuat data akun pengurus...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-12 text-center space-y-2">
                    <ShieldCheck className="w-9 h-9 text-[#96AA9E] mx-auto" />
                    <p className="text-sm font-semibold text-[#577364]">Belum ada akun yang cocok.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF7E8]/60 transition-colors">
                    <td className="px-4 py-3.5">
                      <p className="font-display font-extrabold text-[#0F4C36]">{u.nama}</p>
                      <p className="text-xs text-[#577364]">
                        @{u.username} {u.email ? `• ${u.email}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          u.role === 'ADMIN'
                            ? 'bg-[#0F4C36] text-[#A3D929]'
                            : u.role === 'PENDAMPING_ADMIN'
                            ? 'bg-[#EBF5D6] text-[#0F4C36]'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {(u.izin_modul || []).map((m) => (
                          <span key={m} className="px-2 py-0.5 bg-[#FAF7E8] border border-[#D6DFC8] text-[#0F4C36] text-[11px] font-bold">
                            {m}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          u.status_aktif ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {u.status_aktif ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        <span>{u.status_aktif ? 'Aktif' : 'Nonaktif'}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditId(u.id);
                          setForm({
                            nama: u.nama,
                            username: u.username,
                            email: u.email || '',
                            no_hp: u.no_hp || '',
                            password: '',
                            role: u.role,
                            izin_modul: u.izin_modul || [],
                            status_aktif: u.status_aktif,
                          });
                          setShowModal(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FAF7E8] hover:bg-[#EBF5D6] text-[#0F4C36] text-xs font-extrabold transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E2E6D8]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
                {editId ? 'Edit Akun Pengurus' : 'Tambah Akun Pengurus'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold bg-white focus:outline-none focus:border-[#0F4C36]"
                >
                  <option value="PENDAMPING_ADMIN">PENDAMPING_ADMIN</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">
                Kata Sandi {editId ? '(Kosongkan jika tidak diubah)' : '(Minimal 6 karakter)'}
              </label>
              <input
                type="password"
                required={!editId}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            {form.role === 'PENDAMPING_ADMIN' && (
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-2">Izin Akses Modul</label>
                <div className="space-y-2 bg-[#FAF7E8] border border-[#E2E6D8] p-3.5 rounded-2xl">
                  {MODUL_OPTIONS.map((m) => (
                    <label key={m.key} className="flex items-center gap-2.5 text-xs font-bold text-[#0F4C36] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.izin_modul.includes(m.key)}
                        onChange={() => toggleModul(m.key)}
                      />
                      <span>
                        {m.label} ({m.key})
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <label className="flex items-center gap-2.5 text-sm font-semibold text-[#0F4C36] bg-[#FAF7E8] px-3.5 py-2.5 rounded-xl border border-[#E2E6D8] cursor-pointer">
              <input
                type="checkbox"
                checked={form.status_aktif}
                onChange={(e) => setForm({ ...form, status_aktif: e.target.checked })}
              />
              <span>Akun Aktif</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold text-[#436152]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white text-sm font-extrabold"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
