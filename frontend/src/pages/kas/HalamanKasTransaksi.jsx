import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Search, ArrowUpRight, ArrowDownRight, ArrowLeftRight } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';

const KATEGORI_SUGGESTIONS = [
  'Beli Bibit/Pakan Lele',
  'Operasional Kebun',
  'Listrik & Air',
  'Honor Pengurus',
  'Iuran / Donasi Masuk',
  'Penjualan Lainnya',
];

export default function HalamanKasTransaksi() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [akun, setAkun] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ q: '', jenis: '', akun_id: '' });

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    tanggal: todayYmd(),
    jenis: 'KELUAR',
    akun_id: '',
    kategori_kas: '',
    nominal: '',
    keterangan: '',
  });

  useEffect(() => {
    const catat = String(searchParams.get('catat') || '').toUpperCase();
    if (catat === 'MASUK' || catat === 'KELUAR') {
      setForm((prev) => ({ ...prev, jenis: catat, tanggal: todayYmd() }));
      setShowModal(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [txRes, akRes] = await Promise.all([
        api.get('/kas/transaksi', { params: filter }),
        api.get('/kas/akun'),
      ]);
      setRows(txRes.data?.data || []);
      setAkun(akRes.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filter.jenis, filter.akun_id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/kas/transaksi', {
        ...form,
        nominal: Number(form.nominal),
      });
      toast.success('Transaksi kas berhasil dicatat.');
      setShowModal(false);
      setForm({ tanggal: todayYmd(), jenis: 'KELUAR', akun_id: '', kategori_kas: '', nominal: '', keterangan: '' });
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Transaksi Kas Masuk & Keluar</h1>
          <p className="text-sm text-slate-500">Buku besar mutasi kas otomatis dari POS, Pesanan, Bank Sampah & input manual.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Catat Kas Masuk / Keluar
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filter.q}
            onChange={(e) => setFilter({ ...filter, q: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && loadData()}
            placeholder="Cari no transaksi, kategori, keterangan..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={filter.jenis}
          onChange={(e) => setFilter({ ...filter, jenis: e.target.value })}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
        >
          <option value="">Semua Jenis</option>
          <option value="MASUK">MASUK</option>
          <option value="KELUAR">KELUAR</option>
          <option value="TRANSFER">TRANSFER</option>
        </select>
        <select
          value={filter.akun_id}
          onChange={(e) => setFilter({ ...filter, akun_id: e.target.value })}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
        >
          <option value="">Semua Dompet</option>
          {akun.map((a) => (
            <option key={a.id} value={a.id}>{a.nama_akun}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">No. Transaksi</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-4 py-3">Dompet / Rekening</th>
                <th className="px-4 py-3">Kategori & Keterangan</th>
                <th className="px-4 py-3">Sumber</th>
                <th className="px-4 py-3 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="px-4 py-8 text-center text-slate-500">Memuat transaksi...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="7" className="px-4 py-8 text-center text-slate-500">Belum ada transaksi kas.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">{r.no_transaksi}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatTanggal(r.tanggal)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          r.jenis === 'MASUK'
                            ? 'bg-emerald-100 text-emerald-800'
                            : r.jenis === 'KELUAR'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {r.jenis === 'MASUK' ? <ArrowUpRight className="w-3 h-3" /> : r.jenis === 'KELUAR' ? <ArrowDownRight className="w-3 h-3" /> : <ArrowLeftRight className="w-3 h-3" />}
                        {r.jenis}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">
                      {r.nama_akun}
                      {r.nama_akun_tujuan ? ` → ${r.nama_akun_tujuan}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{r.kategori_kas}</p>
                      {r.keterangan && <p className="text-xs text-slate-500">{r.keterangan}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">{r.sumber_modul}</span>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-extrabold whitespace-nowrap ${
                        r.jenis === 'MASUK' ? 'text-emerald-700' : r.jenis === 'KELUAR' ? 'text-rose-600' : 'text-sky-700'
                      }`}
                    >
                      {r.jenis === 'MASUK' ? '+' : r.jenis === 'KELUAR' ? '-' : ''} {formatRupiah(r.nominal)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Catat Transaksi */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Catat Transaksi Kas Manual</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={form.tanggal}
                  onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jenis</label>
                <select
                  value={form.jenis}
                  onChange={(e) => setForm({ ...form, jenis: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
                >
                  <option value="MASUK">KAS MASUK</option>
                  <option value="KELUAR">KAS KELUAR</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dompet / Rekening</label>
              <select
                required
                value={form.akun_id}
                onChange={(e) => setForm({ ...form, akun_id: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">-- Pilih Dompet/Rekening --</option>
                {akun.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kategori Kas</label>
              <input
                type="text"
                required
                list="kategori-kas-list"
                value={form.kategori_kas}
                onChange={(e) => setForm({ ...form, kategori_kas: e.target.value })}
                placeholder="Contoh: Beli Bibit/Pakan Lele"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <datalist id="kategori-kas-list">
                {KATEGORI_SUGGESTIONS.map((k) => <option key={k} value={k} />)}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nominal (Rp)</label>
              <input
                type="number"
                required
                min="1"
                value={form.nominal}
                onChange={(e) => setForm({ ...form, nominal: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Keterangan</label>
              <textarea
                rows={2}
                value={form.keterangan}
                onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Simpan Transaksi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
