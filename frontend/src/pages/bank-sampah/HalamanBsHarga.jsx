import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Search, Pencil } from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage } from '../../lib/klienApi';

export default function HalamanBsHarga() {
  const [items, setItems] = useState([]);
  const [kategori, setKategori] = useState('');
  const [search, setSearch] = useState('');
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ harga_warga: 0, harga_pengepul: 0, panduan_pilah: '', status_aktif: true });

  const loadData = async () => {
    try {
      const res = await api.get('/bank-sampah/kategori');
      setItems(res.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = items.filter((it) => {
    const matchKat = !kategori || it.kategori_utama === kategori;
    const matchSearch =
      !search ||
      it.kode.toLowerCase().includes(search.toLowerCase()) ||
      it.nama_item.toLowerCase().includes(search.toLowerCase());
    return matchKat && matchSearch;
  });

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/bank-sampah/kategori/${editItem.id}`, {
        harga_warga: Number(form.harga_warga),
        harga_pengepul: Number(form.harga_pengepul),
        panduan_pilah: form.panduan_pilah,
        status_aktif: form.status_aktif,
      });
      toast.success(`Harga ${editItem.kode} berhasil diperbarui.`);
      setEditItem(null);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Master Kategori & Harga Sampah ({items.length} Kode)</h1>
        <p className="text-sm text-slate-500">Daftar 33 kode resmi Bank Sampah Bumi Hade beserta harga warga & pengepul.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode (P5, K1, JELANTAH...) atau nama item..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['', 'Plastik', 'Kertas', 'Logam', 'Kaca', 'Lain-lain'].map((k) => (
            <button
              key={k}
              onClick={() => setKategori(k)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                kategori === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {k || 'Semua'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Nama Item & Panduan</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Satuan</th>
                <th className="px-4 py-3 text-right">Harga Warga</th>
                <th className="px-4 py-3 text-right">Harga Pengepul</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((it) => (
                <tr key={it.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-extrabold text-emerald-800 whitespace-nowrap">{it.kode}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{it.nama_item}</p>
                    {it.panduan_pilah && <p className="text-xs text-slate-500">{it.panduan_pilah}</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{it.kategori_utama}</td>
                  <td className="px-4 py-3 text-slate-600">{it.satuan}</td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">
                    {it.kode === 'B3-ELEKTRONIK' ? 'Donasi (Rp 0)' : formatRupiah(it.harga_warga)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-700">
                    {it.kode === 'B3-ELEKTRONIK' ? 'Rp 0' : formatRupiah(it.harga_pengepul)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        setEditItem(it);
                        setForm({
                          harga_warga: it.harga_warga,
                          harga_pengepul: it.harga_pengepul,
                          panduan_pilah: it.panduan_pilah || '',
                          status_aktif: it.status_aktif,
                        });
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

      {editItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Edit Harga: {editItem.kode}</h2>
            <p className="text-xs text-slate-600 font-semibold">{editItem.nama_item}</p>
            {editItem.kode === 'B3-ELEKTRONIK' ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-semibold">
                Kode B3-ELEKTRONIK terkunci sebagai Donasi (Rp 0).
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Harga Warga (Rp/{editItem.satuan})</label>
                  <input
                    type="number"
                    min="0"
                    value={form.harga_warga}
                    onChange={(e) => setForm({ ...form, harga_warga: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Harga Pengepul (Rp/{editItem.satuan})</label>
                  <input
                    type="number"
                    min="0"
                    value={form.harga_pengepul}
                    onChange={(e) => setForm({ ...form, harga_pengepul: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                  />
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Panduan Pilah</label>
              <textarea
                rows={2}
                value={form.panduan_pilah}
                onChange={(e) => setForm({ ...form, panduan_pilah: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditItem(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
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
