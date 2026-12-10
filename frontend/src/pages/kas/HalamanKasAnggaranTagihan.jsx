import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2, CheckCircle2, Banknote } from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage, todayYmd } from '../../lib/klienApi';

export default function HalamanKasAnggaranTagihan() {
  const [periode, setPeriode] = useState(todayYmd().slice(0, 7));
  const [anggaran, setAnggaran] = useState([]);
  const [tagihan, setTagihan] = useState([]);
  const [akun, setAkun] = useState([]);

  const [formAnggaran, setFormAnggaran] = useState({ kategori_kas: '', batas_anggaran: '' });
  const [formTagihan, setFormTagihan] = useState({ nama_tagihan: '', kategori_kas: 'Listrik & Air', nominal_estimasi: '', tanggal_jatuh_tempo: 15 });
  const [bayarTarget, setBayarTarget] = useState(null);
  const [bayarForm, setBayarForm] = useState({ akun_id: '', nominal_aktual: '', tanggal: todayYmd() });

  const loadAll = async () => {
    try {
      const [angRes, tagRes, akRes] = await Promise.all([
        api.get('/kas/anggaran', { params: { periode } }),
        api.get('/kas/tagihan-rutin'),
        api.get('/kas/akun'),
      ]);
      setAnggaran(angRes.data?.data || []);
      setTagihan(tagRes.data?.data || []);
      setAkun(akRes.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadAll();
  }, [periode]);

  const handleSaveAnggaran = async (e) => {
    e.preventDefault();
    try {
      await api.post('/kas/anggaran', {
        periode_bulan: periode,
        kategori_kas: formAnggaran.kategori_kas,
        batas_anggaran: Number(formAnggaran.batas_anggaran),
      });
      toast.success('Anggaran berhasil disimpan.');
      setFormAnggaran({ kategori_kas: '', batas_anggaran: '' });
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeleteAnggaran = async (id) => {
    try {
      await api.delete(`/kas/anggaran/${id}`);
      toast.success('Anggaran dihapus.');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleCreateTagihan = async (e) => {
    e.preventDefault();
    try {
      await api.post('/kas/tagihan-rutin', {
        ...formTagihan,
        nominal_estimasi: Number(formTagihan.nominal_estimasi),
        tanggal_jatuh_tempo: Number(formTagihan.tanggal_jatuh_tempo),
      });
      toast.success('Tagihan rutin ditambahkan.');
      setFormTagihan({ nama_tagihan: '', kategori_kas: 'Listrik & Air', nominal_estimasi: '', tanggal_jatuh_tempo: 15 });
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleBayarTagihan = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/kas/tagihan-rutin/${bayarTarget.id}/bayar`, {
        akun_id: Number(bayarForm.akun_id),
        nominal_aktual: Number(bayarForm.nominal_aktual),
        tanggal: bayarForm.tanggal,
      });
      toast.success('Tagihan rutin berhasil dibayar & dicatat ke Kas!');
      setBayarTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Anggaran & Tagihan Rutin</h1>
        <p className="text-sm text-slate-500">Pantau realisasi anggaran pengeluaran bulanan dan bayar tagihan rutin operasional.</p>
      </div>

      {/* Section Anggaran */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-900">Anggaran Pengeluaran Bulanan</h2>
          <input
            type="month"
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-bold"
          />
        </div>

        <form onSubmit={handleSaveAnggaran} className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl">
          <input
            type="text"
            required
            value={formAnggaran.kategori_kas}
            onChange={(e) => setFormAnggaran({ ...formAnggaran, kategori_kas: e.target.value })}
            placeholder="Kategori Kas (cth: Beli Bibit/Pakan Lele)"
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          />
          <input
            type="number"
            required
            min="1"
            value={formAnggaran.batas_anggaran}
            onChange={(e) => setFormAnggaran({ ...formAnggaran, batas_anggaran: e.target.value })}
            placeholder="Batas Anggaran (Rp)"
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          />
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold">
            <Plus className="w-4 h-4" />
            Simpan Anggaran
          </button>
        </form>

        <div className="space-y-3">
          {anggaran.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">Belum ada anggaran di periode {periode}.</p>
          ) : (
            anggaran.map((a) => (
              <div key={a.id} className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{a.kategori_kas}</p>
                    <p className="text-xs text-slate-500">
                      Terpakai {formatRupiah(a.terpakai)} dari {formatRupiah(a.batas_anggaran)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-extrabold ${a.persentase > 100 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {a.persentase}%
                    </span>
                    <button onClick={() => handleDeleteAnggaran(a.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      a.persentase > 100 ? 'bg-rose-500' : a.persentase >= 80 ? 'bg-amber-500' : 'bg-emerald-600'
                    }`}
                    style={{ width: `${Math.min(100, a.persentase)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Section Tagihan Rutin */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900">Tagihan Rutin Bulanan</h2>

        <form onSubmit={handleCreateTagihan} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 bg-slate-50 p-3.5 rounded-xl">
          <input
            type="text"
            required
            value={formTagihan.nama_tagihan}
            onChange={(e) => setFormTagihan({ ...formTagihan, nama_tagihan: e.target.value })}
            placeholder="Nama Tagihan"
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          />
          <input
            type="text"
            required
            value={formTagihan.kategori_kas}
            onChange={(e) => setFormTagihan({ ...formTagihan, kategori_kas: e.target.value })}
            placeholder="Kategori Kas"
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          />
          <input
            type="number"
            required
            min="1"
            value={formTagihan.nominal_estimasi}
            onChange={(e) => setFormTagihan({ ...formTagihan, nominal_estimasi: e.target.value })}
            placeholder="Estimasi (Rp)"
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          />
          <button type="submit" className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            <Plus className="w-4 h-4" />
            Tambah
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {tagihan.map((t) => (
            <div key={t.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900">{t.nama_tagihan}</p>
                <p className="text-xs text-slate-500">
                  Kategori: {t.kategori_kas} • Jatuh Tempo: Tgl {t.tanggal_jatuh_tempo} • Estimasi: {formatRupiah(t.nominal_estimasi)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {t.status_bulan_ini === 'SUDAH_BAYAR' ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    SUDAH BAYAR
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setBayarTarget(t);
                      setBayarForm({ akun_id: akun[0]?.id || '', nominal_aktual: t.nominal_estimasi, tanggal: todayYmd() });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <Banknote className="w-4 h-4" />
                    Bayar Tagihan
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {bayarTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleBayarTagihan} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Bayar Tagihan Rutin</h2>
            <p className="text-xs text-slate-600 font-semibold">{bayarTarget.nama_tagihan}</p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dompet / Rekening Pembayar</label>
              <select
                required
                value={bayarForm.akun_id}
                onChange={(e) => setBayarForm({ ...bayarForm, akun_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">-- Pilih Dompet --</option>
                {akun.map((a) => (
                  <option key={a.id} value={a.id}>{a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nominal Aktual (Rp)</label>
              <input
                type="number"
                required
                min="1"
                value={bayarForm.nominal_aktual}
                onChange={(e) => setBayarForm({ ...bayarForm, nominal_aktual: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBayarTarget(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Bayar Sekarang
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
