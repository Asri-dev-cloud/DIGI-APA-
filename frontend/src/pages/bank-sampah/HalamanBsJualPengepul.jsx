import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Truck } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';

export default function HalamanBsJualPengepul() {
  const [kontak, setKontak] = useState([]);
  const [akun, setAkun] = useState([]);
  const [list, setList] = useState([]);
  const [form, setForm] = useState({
    tanggal: todayYmd(),
    kontak_id: '',
    nama_pengepul: '',
    total_berat: '',
    total_nominal: '',
    akun_kas_id: '',
    keterangan: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    try {
      const [kRes, aRes, jRes] = await Promise.all([
        api.get('/kontak', { params: { tipe: 'PENGEPUL_SAMPAH' } }),
        api.get('/kas/akun'),
        api.get('/bank-sampah/jual-pengepul'),
      ]);
      setKontak(kRes.data?.data || []);
      const akunList = aRes.data?.data || [];
      setAkun(akunList);
      setList(jRes.data?.data || []);
      const defaultBs = akunList.find((a) => a.nama_akun.toLowerCase().includes('sampah')) || akunList[0];
      if (defaultBs && !form.akun_kas_id) {
        setForm((f) => ({ ...f, akun_kas_id: String(defaultBs.id) }));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/bank-sampah/jual-pengepul', {
        ...form,
        kontak_id: form.kontak_id ? Number(form.kontak_id) : null,
        akun_kas_id: Number(form.akun_kas_id),
        total_berat: Number(form.total_berat || 0),
        total_nominal: Number(form.total_nominal),
      });
      toast.success('Penjualan ke pengepul berhasil dicatat sebagai Kas Masuk!');
      setForm((f) => ({ ...f, kontak_id: '', nama_pengepul: '', total_berat: '', total_nominal: '', keterangan: '' }));
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Jual Sampah ke Pengepul</h1>
        <p className="text-sm text-slate-500">Hasil penjualan sampah terpilah ke pengepul otomatis tercatat sebagai Kas Masuk.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Jual</label>
            <input
              type="date"
              required
              value={form.tanggal}
              onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Kontak Pengepul</label>
            <select
              value={form.kontak_id}
              onChange={(e) => {
                const k = kontak.find((c) => String(c.id) === e.target.value);
                setForm({ ...form, kontak_id: e.target.value, nama_pengepul: k ? k.nama : form.nama_pengepul });
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            >
              <option value="">-- Input Manual --</option>
              {kontak.map((k) => (
                <option key={k.id} value={k.id}>{k.nama}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Pengepul</label>
            <input
              type="text"
              required
              value={form.nama_pengepul}
              onChange={(e) => setForm({ ...form, nama_pengepul: e.target.value })}
              placeholder="Nama pengepul"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Total Berat (kg)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.total_berat}
              onChange={(e) => setForm({ ...form, total_berat: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Total Nominal Diterima (Rp)</label>
            <input
              type="number"
              required
              min="1"
              value={form.total_nominal}
              onChange={(e) => setForm({ ...form, total_nominal: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Masuk ke Dompet / Rekening</label>
            <select
              required
              value={form.akun_kas_id}
              onChange={(e) => setForm({ ...form, akun_kas_id: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            >
              <option value="">-- Pilih Dompet --</option>
              {akun.map((a) => (
                <option key={a.id} value={a.id}>{a.nama_akun}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Keterangan / Rincian Sampah</label>
          <input
            type="text"
            value={form.keterangan}
            onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
            placeholder="Contoh: P12 20kg, K6 35kg, A3 5kg"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md"
          >
            <Truck className="w-4 h-4" />
            {submitting ? 'Menyimpan...' : 'Catat Penjualan ke Pengepul'}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">Riwayat Penjualan ke Pengepul</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">No. Transaksi</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Pengepul</th>
                <th className="px-4 py-3 text-right">Berat</th>
                <th className="px-4 py-3">Dompet Tujuan</th>
                <th className="px-4 py-3 text-right">Nominal Masuk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.length === 0 ? (
                <tr><td colSpan="6" className="px-4 py-8 text-center text-slate-500">Belum ada penjualan ke pengepul.</td></tr>
              ) : (
                list.map((j) => (
                  <tr key={j.id}>
                    <td className="px-4 py-3 font-bold text-emerald-800">{j.no_transaksi}</td>
                    <td className="px-4 py-3 text-slate-600">{formatTanggal(j.tanggal)}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{j.nama_pengepul}</p>
                      {j.keterangan && <p className="text-xs text-slate-500">{j.keterangan}</p>}
                    </td>
                    <td className="px-4 py-3 text-right">{j.total_berat} kg</td>
                    <td className="px-4 py-3 text-slate-600">{j.nama_akun}</td>
                    <td className="px-4 py-3 text-right font-extrabold text-emerald-700">+ {formatRupiah(j.total_nominal)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
