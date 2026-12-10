import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, ShieldCheck } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/klienApi';

const MODUL_OPTIONS = [
  { key: 'KAS', label: 'Kas & Keuangan' },
  { key: 'POS', label: 'POS Buruan Hade' },
  { key: 'BANK_SAMPAH', label: 'Bank Sampah' },
];

export default function HalamanMasterPengguna() {
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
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
    try {
      const res = await api.get('/users');
      setUsers(res.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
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
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            Manajemen Pengurus & Hak Akses (RBAC)
          </h1>
          <p className="text-sm text-slate-500">Hanya Admin Utama yang dapat menambah/mengatur izin modul Pendamping Admin.</p>
        </div>
        <button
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
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Pendamping Admin
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Nama & Username</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Izin Modul</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{u.nama}</p>
                    <p className="text-xs text-slate-500">@{u.username} {u.email ? `• ${u.email}` : ''}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${u.role === 'ADMIN' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-800'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(u.izin_modul || []).map((m) => (
                        <span key={m} className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-[11px] font-bold">
                          {m}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${u.status_aktif ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}`}>
                      {u.status_aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 text-xs font-bold"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">{editId ? 'Edit Akun Pengurus' : 'Tambah Akun Pengurus'}</h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                >
                  <option value="PENDAMPING_ADMIN">PENDAMPING_ADMIN</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kata Sandi {editId ? '(Kosongkan jika tidak diubah)' : '(Minimal 6 karakter)'}
              </label>
              <input
                type="password"
                required={!editId}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            {form.role === 'PENDAMPING_ADMIN' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Izin Akses Modul</label>
                <div className="space-y-2 bg-slate-50 p-3 rounded-xl">
                  {MODUL_OPTIONS.map((m) => (
                    <label key={m.key} className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.izin_modul.includes(m.key)}
                        onChange={() => toggleModul(m.key)}
                      />
                      {m.label} ({m.key})
                    </label>
                  ))}
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.status_aktif}
                onChange={(e) => setForm({ ...form, status_aktif: e.target.checked })}
              />
              Akun Aktif
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
