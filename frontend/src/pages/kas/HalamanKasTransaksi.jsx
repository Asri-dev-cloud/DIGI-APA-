import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Search, ArrowUpRight, ArrowDownRight, ArrowLeftRight } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import FilterDropdown from '../../components/FilterDropdown';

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

  const totalMasuk = rows
    .filter((r) => r.jenis === 'MASUK')
    .reduce((sum, r) => sum + Number(r.nominal || 0), 0);
  const totalKeluar = rows
    .filter((r) => r.jenis === 'KELUAR')
    .reduce((sum, r) => sum + Number(r.nominal || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C36] tracking-tight">
            Kas Masuk &amp; Keluar
          </h1>
          <p className="text-xs sm:text-sm text-[#436152]">
            Buku besar mutasi kas otomatis dari POS, Pesanan, Bank Sampah &amp; input manual.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs sm:text-sm font-extrabold shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Catat Kas Masuk / Keluar</span>
        </button>
      </div>

      {/* Ringkasan Garis (Tanpa Kotak) */}
      <div className="grid grid-cols-3 gap-4 py-3.5 border-y border-[#D6DFC8]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364]">Total Masuk</p>
          <p className="font-display text-base sm:text-xl font-extrabold text-emerald-700 mt-0.5">
            {formatRupiah(totalMasuk)}
          </p>
        </div>
        <div className="border-l border-[#D6DFC8] pl-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364]">Total Keluar</p>
          <p className="font-display text-base sm:text-xl font-extrabold text-rose-600 mt-0.5">
            {formatRupiah(totalKeluar)}
          </p>
        </div>
        <div className="border-l border-[#D6DFC8] pl-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364]">Mutasi</p>
          <p className="font-display text-base sm:text-xl font-extrabold text-[#0F4C36] mt-0.5">
            {rows.length} <span className="text-xs font-semibold text-[#577364]">data</span>
          </p>
        </div>
      </div>

      {/* Filter Bar Terbuka */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FilterDropdown
            label="Filter"
            activeCount={(filter.jenis ? 1 : 0) + (filter.akun_id ? 1 : 0)}
            onReset={() => setFilter({ ...filter, jenis: '', akun_id: '' })}
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                Jenis Transaksi
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { value: '', label: 'Semua' },
                  { value: 'MASUK', label: 'Masuk' },
                  { value: 'KELUAR', label: 'Keluar' },
                  { value: 'TRANSFER', label: 'Transfer' },
                ].map((opt) => {
                  const active = filter.jenis === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setFilter({ ...filter, jenis: opt.value })}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        active
                          ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                          : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                Dompet / Rekening
              </p>
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-0.5">
                {[
                  { id: '', nama_akun: 'Semua Dompet' },
                  ...akun,
                ].map((a) => {
                  const active = String(filter.akun_id) === String(a.id);
                  return (
                    <button
                      key={a.id || 'all'}
                      type="button"
                      onClick={() => setFilter({ ...filter, akun_id: a.id ? String(a.id) : '' })}
                      className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        active
                          ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                          : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                      }`}
                    >
                      {a.nama_akun}
                    </button>
                  );
                })}
              </div>
            </div>
          </FilterDropdown>

          {(filter.jenis || filter.akun_id) && (
            <span className="text-xs font-semibold text-[#577364]">
              {filter.jenis || 'Semua Jenis'}
              {filter.akun_id
                ? ` • ${akun.find((a) => String(a.id) === String(filter.akun_id))?.nama_akun || ''}`
                : ''}
            </span>
          )}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-4 h-4 text-[#577364] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filter.q}
            onChange={(e) => setFilter({ ...filter, q: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && loadData()}
            placeholder="Cari no transaksi, kategori..."
            className="w-full pl-9 pr-3 py-2 rounded-full bg-white/80 border border-[#D6DFC8] text-xs sm:text-sm text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
          />
        </div>
      </div>

      {/* Desktop Open Ledger Table (Tanpa Kotak Pembungkus) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-[11px] font-extrabold uppercase tracking-wider text-[#577364] border-b-2 border-[#D6DFC8]">
            <tr>
              <th className="py-3 pr-4">No. Transaksi</th>
              <th className="py-3 px-3">Tanggal</th>
              <th className="py-3 px-3">Jenis</th>
              <th className="py-3 px-3">Dompet / Rekening</th>
              <th className="py-3 px-3">Kategori &amp; Keterangan</th>
              <th className="py-3 px-3">Sumber</th>
              <th className="py-3 pl-3 text-right">Nominal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8D6]">
            {loading ? (
              <tr>
                <td colSpan="7" className="py-10 text-center text-[#577364]">Memuat transaksi...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-10 text-center text-[#577364]">Belum ada transaksi kas.</td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="hover:bg-white/60 transition-colors">
                  <td className="py-3.5 pr-4 font-bold text-[#0F4C36] whitespace-nowrap">{r.no_transaksi}</td>
                  <td className="py-3.5 px-3 text-[#436152] whitespace-nowrap">{formatTanggal(r.tanggal)}</td>
                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        r.jenis === 'MASUK'
                          ? 'bg-emerald-100 text-emerald-800'
                          : r.jenis === 'KELUAR'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {r.jenis === 'MASUK' ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : r.jenis === 'KELUAR' ? (
                        <ArrowDownRight className="w-3 h-3" />
                      ) : (
                        <ArrowLeftRight className="w-3 h-3" />
                      )}
                      {r.jenis}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-[#0F4C36] font-medium">
                    {r.nama_akun}
                    {r.nama_akun_tujuan ? ` → ${r.nama_akun_tujuan}` : ''}
                  </td>
                  <td className="py-3.5 px-3">
                    <p className="font-bold text-[#151719]">{r.kategori_kas}</p>
                    {r.keterangan && <p className="text-xs text-[#577364]">{r.keterangan}</p>}
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="text-[11px] font-bold text-[#577364]">{r.sumber_modul}</span>
                  </td>
                  <td
                    className={`py-3.5 pl-3 text-right font-extrabold whitespace-nowrap ${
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

      {/* Mobile Clean Divider List (Tanpa Kotak) */}
      <div className="md:hidden divide-y divide-[#D6DFC8] border-t border-[#D6DFC8]">
        {loading ? (
          <p className="py-8 text-center text-sm text-[#577364]">Memuat transaksi...</p>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#577364]">Belum ada transaksi kas.</p>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="py-3.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    r.jenis === 'MASUK'
                      ? 'bg-emerald-100 text-emerald-700'
                      : r.jenis === 'KELUAR'
                      ? 'bg-rose-100 text-rose-600'
                      : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  {r.jenis === 'MASUK' ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : r.jenis === 'KELUAR' ? (
                    <ArrowDownRight className="w-4 h-4" />
                  ) : (
                    <ArrowLeftRight className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F4C36] truncate">{r.kategori_kas}</p>
                  <p className="text-[11px] text-[#577364]">
                    {formatTanggal(r.tanggal)} • {r.nama_akun}
                    {r.nama_akun_tujuan ? ` → ${r.nama_akun_tujuan}` : ''}
                  </p>
                  {r.keterangan && <p className="text-[11px] text-[#436152] mt-0.5">{r.keterangan}</p>}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p
                  className={`text-sm font-extrabold ${
                    r.jenis === 'MASUK' ? 'text-emerald-700' : r.jenis === 'KELUAR' ? 'text-rose-600' : 'text-sky-700'
                  }`}
                >
                  {r.jenis === 'MASUK' ? '+' : r.jenis === 'KELUAR' ? '-' : ''} {formatRupiah(r.nominal)}
                </p>
                <p className="text-[10px] font-semibold text-[#577364]">{r.no_transaksi}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Catat Transaksi */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">Catat Transaksi Kas Manual</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={form.tanggal}
                  onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jenis</label>
                <select
                  value={form.jenis}
                  onChange={(e) => setForm({ ...form, jenis: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Keterangan</label>
              <textarea
                rows={2}
                value={form.keterangan}
                onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border border-[#D6DFC8] text-sm font-bold text-[#436152]">
                Batal
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#F06418] hover:bg-[#D9530D] text-white text-sm font-extrabold">
                Simpan Transaksi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
