import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2, Scale, CheckCircle2 } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';

export default function HalamanBsSetoran() {
  const [warga, setWarga] = useState([]);
  const [kategori, setKategori] = useState([]);
  const [setoranList, setSetoranList] = useState([]);

  const [wargaId, setWargaId] = useState('');
  const [tanggal, setTanggal] = useState(todayYmd());
  const [catatan, setCatatan] = useState('');
  const [items, setItems] = useState([{ kategori_id: '', berat_qty: '' }]);
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    try {
      const [wRes, kRes, sRes] = await Promise.all([
        api.get('/warga', { params: { aktif: 'true' } }),
        api.get('/bank-sampah/kategori', { params: { aktif: 'true' } }),
        api.get('/bank-sampah/setoran'),
      ]);
      setWarga(wRes.data?.data || []);
      setKategori(kRes.data?.data || []);
      setSetoranList(sRes.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const selectedWarga = warga.find((w) => String(w.id) === String(wargaId));

  const hitungItem = (it) => {
    const kat = kategori.find((k) => String(k.id) === String(it.kategori_id));
    if (!kat) return { kat: null, subtotal: 0 };
    const isB3 = kat.kode === 'B3-ELEKTRONIK';
    const qty = Number(it.berat_qty || 0);
    const subtotal = isB3 ? 0 : Math.round(qty * Number(kat.harga_warga || 0));
    return { kat, subtotal, isB3 };
  };

  const totalBerat = items.reduce((s, it) => s + Number(it.berat_qty || 0), 0);
  const totalNominal = items.reduce((s, it) => s + hitungItem(it).subtotal, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!wargaId) {
      toast.error('Pilih warga penyetor terlebih dahulu.');
      return;
    }
    const validItems = items
      .filter((it) => it.kategori_id && Number(it.berat_qty) > 0)
      .map((it) => ({ kategori_id: Number(it.kategori_id), berat_qty: Number(it.berat_qty) }));

    if (validItems.length === 0) {
      toast.error('Masukkan minimal 1 item sampah dengan berat > 0.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/bank-sampah/setoran', {
        warga_id: Number(wargaId),
        tanggal,
        catatan,
        items: validItems,
      });
      toast.success(`Setoran ${res.data?.data?.no_nota} berhasil! Saldo warga bertambah ${formatRupiah(totalNominal)}.`);
      setItems([{ kategori_id: '', berat_qty: '' }]);
      setCatatan('');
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
        <h1 className="text-2xl font-extrabold text-slate-900">Input Setoran Sampah Warga</h1>
        <p className="text-sm text-slate-500">Catat setoran multi-item untuk menambah saldo tabungan Bank Sampah warga.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Warga Penyetor</label>
            <select
              required
              value={wargaId}
              onChange={(e) => setWargaId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
            >
              <option value="">-- Pilih Warga --</option>
              {warga.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.kode_warga} - {w.nama_warga} ({w.alamat_blok}) • Saldo: {formatRupiah(w.saldo_bank_sampah)}
                </option>
              ))}
            </select>
            {selectedWarga && (
              <p className="text-xs text-emerald-700 font-bold mt-1.5">
                Saldo Tabungan Saat Ini: {formatRupiah(selectedWarga.saldo_bank_sampah)}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Setor</label>
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        {/* Multi-Item */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 uppercase">Daftar Sampah Terpilah</label>
            <button
              type="button"
              onClick={() => setItems([...items, { kategori_id: '', berat_qty: '' }])}
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Baris
            </button>
          </div>

          {items.map((it, idx) => {
            const { kat, subtotal, isB3 } = hitungItem(it);
            return (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-3 rounded-xl">
                <select
                  required
                  value={it.kategori_id}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx].kategori_id = e.target.value;
                    setItems(next);
                  }}
                  className="col-span-12 sm:col-span-6 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  <option value="">-- Pilih Kode Sampah --</option>
                  {kategori.map((k) => (
                    <option key={k.id} value={k.id}>
                      [{k.kode}] {k.nama_item} ({k.kode === 'B3-ELEKTRONIK' ? 'Donasi Rp 0' : `${formatRupiah(k.harga_warga)}/${k.satuan}`})
                    </option>
                  ))}
                </select>
                <div className="col-span-5 sm:col-span-2 relative">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={it.berat_qty}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx].berat_qty = e.target.value;
                      setItems(next);
                    }}
                    placeholder="Berat"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                  />
                  {kat && (
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                      {kat.satuan}
                    </span>
                  )}
                </div>
                <div className="col-span-5 sm:col-span-3 text-right">
                  {isB3 ? (
                    <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-1 rounded-lg">Donasi Rp 0</span>
                  ) : (
                    <span className="text-sm font-extrabold text-emerald-700">{formatRupiah(subtotal)}</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={items.length === 1}
                  onClick={() => setItems(items.filter((_, i) => i !== idx))}
                  className="col-span-2 sm:col-span-1 flex justify-center text-rose-500 disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-200">
          <div>
            <p className="text-xs text-slate-500">Total Berat/Volume: <span className="font-bold text-slate-800">{totalBerat.toFixed(2)} kg/L</span></p>
            <p className="text-lg font-extrabold text-emerald-700">Total Masuk Tabungan: {formatRupiah(totalNominal)}</p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Menyimpan...' : 'Simpan Setoran'}
          </button>
        </div>
      </form>

      {/* Riwayat Setoran */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Scale className="w-4 h-4 text-emerald-600" />
          Riwayat Setoran Terbaru
        </h2>
        {setoranList.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">Belum ada setoran sampah.</p>
        ) : (
          <div className="space-y-2.5">
            {setoranList.map((s) => (
              <div key={s.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-emerald-800">{s.no_nota}</span>
                    <span className="text-sm font-bold text-slate-900 ml-2">{s.nama_warga} ({s.kode_warga})</span>
                    <span className="text-xs text-slate-500 ml-2">{formatTanggal(s.tanggal)}</span>
                  </div>
                  <span className="text-sm font-extrabold text-emerald-700">+ {formatRupiah(s.total_nominal_warga)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(s.items || []).map((it) => (
                    <span key={it.id} className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                      {it.kode_snapshot}: {it.berat_qty} {it.satuan_snapshot}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
