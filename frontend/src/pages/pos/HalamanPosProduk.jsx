import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil } from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage } from '../../lib/klienApi';

export default function HalamanPosProduk() {
  const [produk, setProduk] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    kode_produk: '',
    nama_produk: '',
    kategori: 'Sayuran',
    satuan: 'ikat',
    harga_jual: '',
    stok: '',
    status_aktif: true,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/pos/produk');
      setProduk(res.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({ kode_produk: '', nama_produk: '', kategori: 'Sayuran', satuan: 'ikat', harga_jual: '', stok: '0', status_aktif: true });
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditId(p.id);
    setForm({
      kode_produk: p.kode_produk,
      nama_produk: p.nama_produk,
      kategori: p.kategori,
      satuan: p.satuan,
      harga_jual: p.harga_jual,
      stok: p.stok,
      status_aktif: p.status_aktif,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        harga_jual: Number(form.harga_jual),
        stok: Number(form.stok),
      };
      if (editId) {
        await api.put(`/pos/produk/${editId}`, payload);
        toast.success('Produk panen diperbarui.');
      } else {
        await api.post('/pos/produk', payload);
        toast.success('Produk panen ditambahkan.');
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
          <h1 className="text-2xl font-extrabold text-slate-900">Stok Produk Panen Buruan Hade</h1>
          <p className="text-sm text-slate-500">Kelola harga jual dan stok (mendukung satuan desimal seperti kg/ons).</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk Panen
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Nama Produk</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-right">Harga Jual</th>
                <th className="px-4 py-3 text-right">Stok</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="px-4 py-8 text-center text-slate-500">Memuat produk...</td></tr>
              ) : (
                produk.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-emerald-800">{p.kode_produk}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{p.nama_produk}</td>
                    <td className="px-4 py-3 text-slate-600">{p.kategori}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatRupiah(p.harga_jual)} / {p.satuan}</td>
                    <td className="px-4 py-3 text-right font-extrabold text-slate-900">{p.stok} {p.satuan}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${p.status_aktif ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                        {p.status_aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(p)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-xs font-bold">
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">{editId ? 'Edit Produk Panen' : 'Tambah Produk Panen'}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kode Produk</label>
                <input
                  type="text"
                  value={form.kode_produk}
                  onChange={(e) => setForm({ ...form, kode_produk: e.target.value.toUpperCase() })}
                  placeholder="Otomatis jika kosong"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                <select
                  value={form.kategori}
                  onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="Sayuran">Sayuran</option>
                  <option value="Buah">Buah</option>
                  <option value="Perikanan">Perikanan</option>
                  <option value="Olahan">Olahan</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Produk</label>
              <input
                type="text"
                required
                value={form.nama_produk}
                onChange={(e) => setForm({ ...form, nama_produk: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Satuan</label>
                <select
                  value={form.satuan}
                  onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="ikat">ikat</option>
                  <option value="kg">kg</option>
                  <option value="ons">ons</option>
                  <option value="ekor">ekor</option>
                  <option value="pack">pack</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Harga (Rp)</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={form.harga_jual}
                  onChange={(e) => setForm({ ...form, harga_jual: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Stok</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  min="0"
                  value={form.stok}
                  onChange={(e) => setForm({ ...form, stok: e.target.value })}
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
              Produk Aktif Dijual di Kasir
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
