import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Banknote } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';

export default function HalamanBsPenarikan() {
  const [warga, setWarga] = useState([]);
  const [akun, setAkun] = useState([]);
  const [penarikanList, setPenarikanList] = useState([]);

  const [form, setForm] = useState({
    warga_id: '',
    tanggal: todayYmd(),
    metode: 'Tunai',
    nominal_tarik: '',
    akun_kas_id: '',
    keterangan: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    try {
      const [wRes, aRes, pRes] = await Promise.all([
        api.get('/warga', { params: { aktif: 'true' } }),
        api.get('/kas/akun'),
        api.get('/bank-sampah/penarikan'),
      ]);
      setWarga(wRes.data?.data || []);
      const akunList = aRes.data?.data || [];
      setAkun(akunList);
      setPenarikanList(pRes.data?.data || []);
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

  const selectedWarga = warga.find((w) => String(w.id) === String(form.warga_id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/bank-sampah/penarikan', {
        ...form,
        warga_id: Number(form.warga_id),
        akun_kas_id: Number(form.akun_kas_id),
        nominal_tarik: Number(form.nominal_tarik),
      });
      toast.success(`Penarikan ${res.data?.data?.no_penarikan} berhasil! Kas otomatis berkurang.`);
      setForm((f) => ({ ...f, warga_id: '', nominal_tarik: '', keterangan: '' }));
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
        <h1 className="text-2xl font-extrabold text-slate-900">Penarikan Tabungan Warga</h1>
        <p className="text-sm text-slate-500">Pencairan resmi tabungan Bank Sampah warga. Otomatis memotong saldo warga dan mencatat Kas Keluar.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Warga</label>
            <select
              required
              value={form.warga_id}
              onChange={(e) => setForm({ ...form, warga_id: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
            >
              <option value="">-- Pilih Warga --</option>
              {warga.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.kode_warga} - {w.nama_warga} (Saldo: {formatRupiah(w.saldo_bank_sampah)})
                </option>
              ))}
            </select>
            {selectedWarga && (
              <p className="text-xs font-bold text-emerald-700 mt-1">
                Maksimal Penarikan: {formatRupiah(selectedWarga.saldo_bank_sampah)}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Pencairan</label>
            <input
              type="date"
              required
              value={form.tanggal}
              onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Metode Pencairan</label>
            <select
              value={form.metode}
              onChange={(e) => setForm({ ...form, metode: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
            >
              <option value="Tunai">Tunai</option>
              <option value="Transfer">Transfer</option>
              <option value="Pencairan Tahunan">Pencairan Tahunan</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Sumber Dompet / Rekening Kas</label>
            <select
              required
              value={form.akun_kas_id}
              onChange={(e) => setForm({ ...form, akun_kas_id: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            >
              <option value="">-- Pilih Dompet --</option>
              {akun.map((a) => (
                <option key={a.id} value={a.id}>{a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nominal Tarik (Rp)</label>
            <input
              type="number"
              required
              min="1"
              max={selectedWarga ? selectedWarga.saldo_bank_sampah : undefined}
              value={form.nominal_tarik}
              onChange={(e) => setForm({ ...form, nominal_tarik: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md"
          >
            <Banknote className="w-4 h-4" />
            {submitting ? 'Memproses...' : 'Proses Penarikan Tabungan'}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">Riwayat Penarikan Tabungan</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">No. Penarikan</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Warga</th>
                <th className="px-4 py-3">Metode</th>
                <th className="px-4 py-3">Sumber Kas</th>
                <th className="px-4 py-3 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {penarikanList.length === 0 ? (
                <tr><td colSpan="6" className="px-4 py-8 text-center text-slate-500">Belum ada penarikan tabungan.</td></tr>
              ) : (
                penarikanList.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">{p.no_penarikan}</td>
                    <td className="px-4 py-3 text-slate-600">{formatTanggal(p.tanggal)}</td>
                    <td className="px-4 py-3 font-semibold">{p.nama_warga} ({p.kode_warga})</td>
                    <td className="px-4 py-3">{p.metode}</td>
                    <td className="px-4 py-3 text-slate-600">{p.nama_akun}</td>
                    <td className="px-4 py-3 text-right font-extrabold text-rose-600">{formatRupiah(p.nominal_tarik)}</td>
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
