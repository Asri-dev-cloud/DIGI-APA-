import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Search } from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage } from '../../lib/klienApi';

export default function HalamanMasterWarga() {
  const [warga, setWarga] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ kode_warga: '', nama_warga: '', alamat_blok: '', no_hp: '', status_aktif: true });

  const loadData = async () => {
    try {
      const res = await api.get('/warga');
      setWarga(res.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/warga/${editId}`, form);
        toast.success('Data warga diperbarui.');
      } else {
        await api.post('/warga', form);
        toast.success('Warga baru berhasil ditambahkan (beserta kontak otomatis).');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const filtered = warga.filter(
    (w) =>
      !search ||
      w.kode_warga.toLowerCase().includes(search.toLowerCase()) ||
      w.nama_warga.toLowerCase().includes(search.toLowerCase()) ||
      (w.alamat_blok || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Data Warga Bumi Hade</h1>
          <p className="text-sm text-slate-500">Daftar warga & saldo tabungan Bank Sampah masing-masing.</p>
        </div>
        <button
          onClick={() => {
            setEditId(null);
            setForm({ kode_warga: '', nama_warga: '', alamat_blok: '', no_hp: '', status_aktif: true });
            setShowModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Warga
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode warga (BH-001), nama, atau blok..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Nama Warga</th>
                <th className="px-4 py-3">Alamat / Blok</th>
                <th className="px-4 py-3">No. HP</th>
                <th className="px-4 py-3 text-right">Saldo Bank Sampah</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-extrabold text-emerald-800">{w.kode_warga}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{w.nama_warga}</td>
                  <td className="px-4 py-3 text-slate-600">{w.alamat_blok || '-'}</td>
                  <td className="px-4 py-3 text-slate-600">{w.no_hp || '-'}</td>
                  <td className="px-4 py-3 text-right font-extrabold text-emerald-700">{formatRupiah(w.saldo_bank_sampah)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${w.status_aktif ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                      {w.status_aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        setEditId(w.id);
                        setForm({
                          kode_warga: w.kode_warga,
                          nama_warga: w.nama_warga,
                          alamat_blok: w.alamat_blok || '',
                          no_hp: w.no_hp || '',
                          status_aktif: w.status_aktif,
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
            <h2 className="text-lg font-extrabold text-slate-900">{editId ? 'Edit Data Warga' : 'Tambah Warga Baru'}</h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kode Warga</label>
              <input
                type="text"
                value={form.kode_warga}
                onChange={(e) => setForm({ ...form, kode_warga: e.target.value.toUpperCase() })}
                placeholder="Kosongkan untuk otomatis (BH-XXX)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Warga</label>
              <input
                type="text"
                required
                value={form.nama_warga}
                onChange={(e) => setForm({ ...form, nama_warga: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Alamat / Blok</label>
                <input
                  type="text"
                  value={form.alamat_blok}
                  onChange={(e) => setForm({ ...form, alamat_blok: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">No. HP</label>
                <input
                  type="text"
                  value={form.no_hp}
                  onChange={(e) => setForm({ ...form, no_hp: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.status_aktif}
                onChange={(e) => setForm({ ...form, status_aktif: e.target.checked })}
              />
              Status Warga Aktif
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
