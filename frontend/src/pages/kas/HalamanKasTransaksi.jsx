import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Search, ArrowUpRight, ArrowDownRight, ArrowLeftRight, X, Store, Recycle, Wallet } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import FilterDropdown from '../../components/FilterDropdown';

const KATEGORI_MART = [
  'Beli Bibit/Pakan Lele',
  'Operasional Kebun / Mart',
  'Listrik & Air',
  'Honor Pengurus Mart',
  'Iuran / Donasi Masuk',
  'Penjualan Lainnya',
];

const KATEGORI_BANK_SAMPAH = [
  'Operasional Bank Sampah',
  'Beli Karung / Timbangan',
  'Honor Pengurus Bank Sampah',
  'Penjualan Sampah Lainnya',
  'Bantuan / Hibah Bank Sampah',
];

const getUnitAkun = (a) => (a?.unit_usaha === 'BANK_SAMPAH' || /sampah/i.test(String(a?.nama_akun || '')) ? 'BANK_SAMPAH' : 'MART');

export default function HalamanKasTransaksi() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [akun, setAkun] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ q: '', jenis: '', akun_id: '', unit_usaha: '' });

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    tanggal: todayYmd(),
    jenis: 'KELUAR',
    unit_usaha: 'MART',
    akun_id: '',
    kategori_kas: '',
    nominal: '',
    keterangan: '',
  });

  useEffect(() => {
    const catat = String(searchParams.get('catat') || '').toUpperCase();
    if (catat === 'MASUK' || catat === 'KELUAR') {
      setForm((prev) => ({
        ...prev,
        jenis: catat,
        unit_usaha: filter.unit_usaha || prev.unit_usaha || 'MART',
        akun_id: '',
        tanggal: todayYmd(),
      }));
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
  }, [filter.jenis, filter.akun_id, filter.unit_usaha]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/kas/transaksi', {
        ...form,
        nominal: Number(form.nominal),
      });
      toast.success('Transaksi kas berhasil dicatat.');
      setShowModal(false);
      setForm({
        tanggal: todayYmd(),
        jenis: 'KELUAR',
        unit_usaha: filter.unit_usaha || 'MART',
        akun_id: '',
        kategori_kas: '',
        nominal: '',
        keterangan: '',
      });
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const filteredAkun = filter.unit_usaha
    ? akun.filter((a) => getUnitAkun(a) === filter.unit_usaha)
    : akun;
  const modalAkunOptions = akun.filter((a) => getUnitAkun(a) === form.unit_usaha);
  const kategoriSuggestions = form.unit_usaha === 'BANK_SAMPAH' ? KATEGORI_BANK_SAMPAH : KATEGORI_MART;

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
          onClick={() => {
            setForm((prev) => ({
              ...prev,
              unit_usaha: filter.unit_usaha || 'MART',
              akun_id: '',
            }));
            setShowModal(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs sm:text-sm font-extrabold shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Catat Kas Masuk / Keluar</span>
        </button>
      </div>

      {/* Tab Unit Usaha: Semua | Mart | Bank Sampah */}
      <div className="grid grid-cols-3 sm:inline-flex gap-1 p-1 rounded-2xl bg-white/90 border border-[#D6DFC8] shadow-xs">
        {[
          { value: '', label: 'Semua', fullLabel: 'Semua Unit', Icon: Wallet },
          { value: 'MART', label: 'Kas Mart', fullLabel: 'Kas Mart (Buruan Hade)', Icon: Store },
          { value: 'BANK_SAMPAH', label: 'Bank Sampah', fullLabel: 'Kas Bank Sampah', Icon: Recycle },
        ].map(({ value, label, fullLabel, Icon }) => {
          const active = filter.unit_usaha === value;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setFilter({ ...filter, unit_usaha: value, akun_id: '' })}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all whitespace-nowrap ${
                active
                  ? 'bg-[#0F4C36] text-white shadow-sm'
                  : 'text-[#436152] hover:bg-[#FAF7E8]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">{label}</span>
              <span className="hidden sm:inline">{fullLabel}</span>
            </button>
          );
        })}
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
                  ...filteredAkun,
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
                    <div className="flex flex-col items-start gap-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          r.unit_usaha === 'BANK_SAMPAH'
                            ? 'bg-lime-100 text-emerald-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {r.unit_usaha === 'BANK_SAMPAH' ? 'Bank Sampah' : 'Mart'}
                      </span>
                      <span className="text-[10px] font-bold text-[#577364]">{r.sumber_modul}</span>
                    </div>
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
        <div
          className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl border border-[#D6DFC8]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#FAF7E8] border-b border-[#E2E8D6] shrink-0">
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                  Catat Transaksi Kas Manual
                </h2>
                <p className="text-[11px] text-[#577364]">
                  Pilih unit usaha &amp; dompet agar arus kas tetap terpisah rapi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup"
                className="p-2 rounded-full bg-white hover:bg-[#EFEAD2] text-[#436152] border border-[#D6DFC8] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-5 py-4 space-y-4">
              {/* Unit Usaha */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#577364] mb-1.5">
                  Unit Usaha
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'MART', label: 'Mart (Buruan Hade)', Icon: Store },
                    { value: 'BANK_SAMPAH', label: 'Bank Sampah', Icon: Recycle },
                  ].map(({ value, label, Icon }) => {
                    const active = form.unit_usaha === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setForm({ ...form, unit_usaha: value, akun_id: '' })}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-extrabold border transition-all ${
                          active
                            ? 'bg-[#0F4C36] text-white border-[#0F4C36] shadow-sm'
                            : 'bg-[#FAF7E8]/60 text-[#436152] border-[#D6DFC8] hover:bg-[#FAF7E8]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Jenis & Tanggal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#577364] mb-1.5">
                    Jenis Transaksi
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, jenis: 'MASUK' })}
                      className={`flex items-center justify-center gap-1 py-2.5 px-2.5 rounded-xl text-xs font-extrabold border transition-all ${
                        form.jenis === 'MASUK'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white text-emerald-800 border-[#D6DFC8] hover:bg-emerald-50'
                      }`}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Masuk
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, jenis: 'KELUAR' })}
                      className={`flex items-center justify-center gap-1 py-2.5 px-2.5 rounded-xl text-xs font-extrabold border transition-all ${
                        form.jenis === 'KELUAR'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : 'bg-white text-rose-700 border-[#D6DFC8] hover:bg-rose-50'
                      }`}
                    >
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      Keluar
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#577364] mb-1.5">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={form.tanggal}
                    onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D6DFC8] text-sm font-semibold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
                  />
                </div>
              </div>

              {/* Dompet / Rekening */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#577364] mb-1.5">
                  Dompet {form.unit_usaha === 'BANK_SAMPAH' ? 'Bank Sampah' : 'Mart'}
                </label>
                {modalAkunOptions.length === 0 ? (
                  <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                    Belum ada dompet untuk unit ini. Tambahkan dulu di menu Dompet &amp; Rekening.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {modalAkunOptions.map((a) => {
                      const selected = String(form.akun_id) === String(a.id);
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setForm({ ...form, akun_id: String(a.id) })}
                          className={`text-left px-3.5 py-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                            selected
                              ? 'bg-[#EBF5D6] border-[#0F4C36] ring-1 ring-[#0F4C36]'
                              : 'bg-white border-[#D6DFC8] hover:bg-[#FAF7E8]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#0F4C36] truncate">{a.nama_akun}</p>
                            <p className="text-[11px] font-semibold text-[#577364]">
                              {formatRupiah(a.saldo_saat_ini)}
                            </p>
                          </div>
                          <Wallet className={`w-4 h-4 shrink-0 ${selected ? 'text-[#0F4C36]' : 'text-[#9BB0A3]'}`} />
                        </button>
                      );
                    })}
                  </div>
                )}
                <input
                  type="text"
                  required
                  value={form.akun_id}
                  onChange={() => {}}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="sr-only"
                />
              </div>

              {/* Kategori Kas */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#577364] mb-1.5">
                  Kategori Kas
                </label>
                <input
                  type="text"
                  required
                  list="kategori-kas-list"
                  value={form.kategori_kas}
                  onChange={(e) => setForm({ ...form, kategori_kas: e.target.value })}
                  placeholder={
                    form.unit_usaha === 'BANK_SAMPAH'
                      ? 'Contoh: Operasional Bank Sampah'
                      : 'Contoh: Beli Bibit/Pakan Lele'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm text-[#151719] focus:outline-none focus:border-[#0F4C36]"
                />
                <datalist id="kategori-kas-list">
                  {kategoriSuggestions.map((k) => <option key={k} value={k} />)}
                </datalist>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {kategoriSuggestions.slice(0, 4).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setForm({ ...form, kategori_kas: k })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                        form.kategori_kas === k
                          ? 'bg-[#0F4C36] text-white border-[#0F4C36]'
                          : 'bg-[#FAF7E8] text-[#436152] border-[#D6DFC8] hover:bg-[#EFEAD2]'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>

              {/* Nominal */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#577364] mb-1.5">
                  Nominal
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-extrabold text-[#577364]">
                    Rp
                  </span>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.nominal}
                    onChange={(e) => setForm({ ...form, nominal: e.target.value })}
                    placeholder="0"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D6DFC8] text-base font-extrabold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[10000, 20000, 50000, 100000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setForm({ ...form, nominal: String(amt) })}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FAF7E8] text-[#0F4C36] border border-[#D6DFC8] hover:bg-[#EBF5D6]"
                    >
                      {amt / 1000}rb
                    </button>
                  ))}
                </div>
              </div>

              {/* Keterangan */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#577364] mb-1.5">
                  Keterangan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={form.keterangan}
                  onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                  placeholder="Catatan singkat transaksi..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm text-[#151719] focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 bg-[#FAF7E8] border-t border-[#E2E8D6] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2.5 rounded-full bg-white border border-[#D6DFC8] hover:bg-[#EFEAD2] text-xs font-bold text-[#436152] transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!form.akun_id}
                className="px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold shadow-sm transition-colors"
              >
                Simpan Transaksi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
