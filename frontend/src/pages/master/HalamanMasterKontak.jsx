import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/klienApi';

const TIPE_LIST = ['WARGA', 'PEMBELI_LUAR', 'SUPPLIER', 'PENGEPUL_SAMPAH', 'LAINNYA'];

export default function HalamanMasterKontak() {
  const [kontak, setKontak] = useState([]);
  const [tipeFilter, setTipeFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ tipe_kontak: 'PEMBELI_LUAR', nama: '', no_hp: '', alamat: '', catatan: '' });

  const loadData = async () => {
    try {
      const res = await api.get('/kontak', { params: tipeFilter ? { tipe: tipeFilter } : {} });
      setKontak(res.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, [tipeFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/kontak/${editId}`, form);
        toast.success('Kontak diperbarui.');
      } else {
        await api.post('/kontak', form);
        toast.success('Kontak ditambahkan.');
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
          <h1 className="text-2xl font-extrabold text-slate-900">Data Kontak Relasi Keuangan</h1>
          <p className="text-sm text-slate-500">Warga, pembeli luar, supplier bibit/pakan, dan pengepul sampah.</p>
        </div>
        <button
          onClick={() => {
            setEditId(null);
            setForm({ tipe_kontak: 'PEMBELI_LUAR', nama: '', no_hp: '', alamat: '', catatan: '' });
            setShowModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Kontak
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['', ...TIPE_LIST].map((t) => (
          <button
            key={t}
            onClick={() => setTipeFilter(t)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tipeFilter === t ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {t || 'Semua Tipe'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Tipe</th>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">No. HP</th>
                <th className="px-4 py-3">Alamat & Catatan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {kontak.map((k) => (
                <tr key={k.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-[11px] font-bold">
                      {k.tipe_kontak}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">{k.nama}</td>
                  <td className="px-4 py-3 text-slate-600">{k.no_hp || '-'}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p>{k.alamat || '-'}</p>
                    {k.catatan && <p className="text-slate-400">{k.catatan}</p>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        setEditId(k.id);
                        setForm({
                          tipe_kontak: k.tipe_kontak,
                          nama: k.nama,
                          no_hp: k.no_hp || '',
                          alamat: k.alamat || '',
                          catatan: k.catatan || '',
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
            <h2 className="text-lg font-extrabold text-slate-900">{editId ? 'Edit Kontak' : 'Tambah Kontak'}</h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tipe Kontak</label>
              <select
                value={form.tipe_kontak}
                onChange={(e) => setForm({ ...form, tipe_kontak: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
              >
                {TIPE_LIST.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama</label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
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
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Alamat</label>
              <input
                type="text"
                value={form.alamat}
                onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Catatan</label>
              <input
                type="text"
                value={form.catatan}
                onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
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
