import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Banknote,
  Search,
  Wallet,
  Scale,
  History,
  Users,
  MapPin,
  Phone,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../../components/FilterDropdown';
import MobileScrollHint from '../../components/MobileScrollHint';

export default function HalamanBsPenarikan() {
  const [warga, setWarga] = useState([]);
  const [akun, setAkun] = useState([]);
  const [penarikanList, setPenarikanList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState('saldo'); // saldo | riwayat
  const [search, setSearch] = useState('');
  const [saldoFilter, setSaldoFilter] = useState('ALL'); // ALL | ADA_SALDO | KOSONG

  const [tarikTarget, setTarikTarget] = useState(null);
  const [form, setForm] = useState({
    tanggal: todayYmd(),
    metode: 'Tunai',
    nominal_tarik: '',
    akun_kas_id: '',
    keterangan: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [wRes, aRes, pRes] = await Promise.all([
        api.get('/warga', { params: { aktif: 'true' } }),
        api.get('/kas/akun'),
        api.get('/bank-sampah/penarikan'),
      ]);
      setWarga(wRes.data?.data || []);
      const allAkun = aRes.data?.data || [];
      const akunList = allAkun.filter((a) => (a.unit_usaha ? a.unit_usaha === 'BANK_SAMPAH' : /sampah/i.test(String(a.nama_akun || ''))));
      setAkun(akunList);
      setPenarikanList(pRes.data?.data || []);
      const defaultBs = akunList[0];
      if (defaultBs && !form.akun_kas_id) {
        setForm((f) => ({ ...f, akun_kas_id: String(defaultBs.id) }));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const stats = useMemo(() => {
    const totalWarga = warga.length;
    const totalSaldo = warga.reduce((s, w) => s + Number(w.saldo_bank_sampah || 0), 0);
    const totalCair = penarikanList.reduce((s, p) => s + Number(p.nominal_tarik || 0), 0);
    return { totalWarga, totalSaldo, totalCair };
  }, [warga, penarikanList]);

  const filteredWarga = useMemo(() => {
    const q = search.trim().toLowerCase();
    return warga.filter((w) => {
      const saldo = Number(w.saldo_bank_sampah || 0);
      if (saldoFilter === 'ADA_SALDO' && saldo <= 0) return false;
      if (saldoFilter === 'KOSONG' && saldo > 0) return false;
      if (!q) return true;
      return (
        String(w.nama_warga || '').toLowerCase().includes(q) ||
        String(w.kode_warga || '').toLowerCase().includes(q) ||
        String(w.alamat_blok || '').toLowerCase().includes(q)
      );
    });
  }, [warga, search, saldoFilter]);

  const filteredRiwayat = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return penarikanList;
    return penarikanList.filter(
      (p) =>
        String(p.no_penarikan || '').toLowerCase().includes(q) ||
        String(p.nama_warga || '').toLowerCase().includes(q) ||
        String(p.kode_warga || '').toLowerCase().includes(q)
    );
  }, [penarikanList, search]);

  const openTarikModal = (w) => {
    setTarikTarget(w);
    setForm((f) => ({
      ...f,
      tanggal: todayYmd(),
      nominal_tarik: '',
      keterangan: '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tarikTarget || submitting) return;
    setSubmitting(true);
    try {
      const res = await api.post('/bank-sampah/penarikan', {
        ...form,
        warga_id: Number(tarikTarget.id),
        akun_kas_id: Number(form.akun_kas_id),
        nominal_tarik: Number(form.nominal_tarik),
      });
      toast.success(`Penarikan ${res.data?.data?.no_penarikan} berhasil! Kas otomatis berkurang.`);
      setTarikTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner with Ginkgo Pattern */}
      <div className="rounded-3xl bg-[#A3D929] text-[#0F4C36] p-5 sm:p-6 shadow-sm relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
          style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F4C36]">
              Saldo &amp; Penarikan Tabungan Warga
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Pantau info saldo tabungan Bank Sampah per warga dan lakukan pencairan dana langsung per warga.
            </p>
          </div>

          <Link
            to="/bank-sampah/setoran"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/85 hover:bg-white text-[#0F4C36] text-xs font-extrabold shadow-xs transition-colors self-start lg:self-auto"
          >
            <Scale className="w-4 h-4" />
            <span>Input Setoran Sampah</span>
          </Link>
        </div>
      </div>

      {/* Clean Open Stats Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#D6DFC8] px-1">
        <div className="pr-3">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Warga Aktif</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#0F4C36]">{stats.totalWarga}</p>
        </div>
        <div className="px-3 sm:px-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Saldo Warga</p>
          <p className="font-display text-base sm:text-2xl font-extrabold text-emerald-700">{formatRupiah(stats.totalSaldo)}</p>
        </div>
        <div className="pl-3 sm:pl-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Dicairkan</p>
          <p className="font-display text-base sm:text-2xl font-extrabold text-[#F06418]">{formatRupiah(stats.totalCair)}</p>
        </div>
      </div>

      {/* Tab Switcher + Search & Filter */}
      <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] self-start">
            <button
              type="button"
              onClick={() => setViewMode('saldo')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold transition-all ${
                viewMode === 'saldo'
                  ? 'bg-[#0F4C36] text-white shadow-xs'
                  : 'text-[#436152] hover:text-[#0F4C36]'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Saldo Per Warga ({warga.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('riwayat')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold transition-all ${
                viewMode === 'riwayat'
                  ? 'bg-[#0F4C36] text-white shadow-xs'
                  : 'text-[#436152] hover:text-[#0F4C36]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Riwayat Penarikan ({penarikanList.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 flex-1 sm:max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#577364] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={viewMode === 'saldo' ? 'Cari nama, kode warga, atau blok...' : 'Cari no penarikan atau warga...'}
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            {viewMode === 'saldo' && (
              <FilterDropdown
                label="Filter"
                activeCount={saldoFilter !== 'ALL' ? 1 : 0}
                align="right"
                onReset={() => setSaldoFilter('ALL')}
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                    Status Saldo
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {[
                      { id: 'ALL', label: 'Semua Warga' },
                      { id: 'ADA_SALDO', label: 'Ada Saldo (> Rp 0)' },
                      { id: 'KOSONG', label: 'Saldo Kosong (Rp 0)' },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSaldoFilter(st.id)}
                        className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                          saldoFilter === st.id
                            ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                            : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </FilterDropdown>
            )}
          </div>
        </div>
      </div>

      {/* VIEW 1: INFO SALDO TABUNGAN PER WARGA (TABEL BERSIH) */}
      {viewMode === 'saldo' && (
        <div className="bg-white rounded-2xl border border-[#E2E6D8] overflow-hidden shadow-xs">
          <MobileScrollHint />
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF7E8] text-[11px] font-extrabold uppercase tracking-wider text-[#436152] border-b border-[#E2E6D8] whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Kode</th>
                  <th className="px-4 py-3.5">Nama Warga</th>
                  <th className="px-4 py-3.5">Alamat / Blok</th>
                  <th className="px-4 py-3.5">No. HP</th>
                  <th className="px-4 py-3.5 text-right">Saldo Tabungan</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3EA]">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-10 text-center text-sm text-[#577364]">
                      Memuat data saldo tabungan warga...
                    </td>
                  </tr>
                ) : filteredWarga.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-12 text-center space-y-2">
                      <Users className="w-9 h-9 text-[#96AA9E] mx-auto" />
                      <p className="text-sm font-semibold text-[#577364]">Tidak ada data warga yang cocok.</p>
                    </td>
                  </tr>
                ) : (
                  filteredWarga.map((w) => {
                    const saldo = Number(w.saldo_bank_sampah || 0);
                    const bisaTarik = saldo > 0;
                    return (
                      <tr key={w.id} className="hover:bg-[#FAF7E8]/60 transition-colors">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="px-2 py-0.5 bg-[#FAF7E8] border border-[#D6DFC8] text-xs font-extrabold text-[#0F4C36]">
                            {w.kode_warga}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-display font-extrabold text-[#0F4C36]">
                          {w.nama_warga}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#577364]">
                          {w.alamat_blok || '-'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#577364]">
                          {w.no_hp || '-'}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <span className={`font-display text-sm font-extrabold ${bisaTarik ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {formatRupiah(saldo)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={!bisaTarik}
                            onClick={() => openTarikModal(w)}
                            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold transition-all ${
                              bisaTarik
                                ? 'bg-[#F06418] hover:bg-[#D9530D] text-white shadow-xs'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>Tarik Dana</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: RIWAYAT PENARIKAN */}
      {viewMode === 'riwayat' && (
        <div className="bg-white rounded-2xl border border-[#E2E6D8] overflow-hidden shadow-xs">
          <MobileScrollHint />
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF7E8] text-[11px] font-extrabold uppercase tracking-wider text-[#436152] border-b border-[#E2E6D8] whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">No. Penarikan</th>
                  <th className="px-4 py-3.5">Tanggal</th>
                  <th className="px-4 py-3.5">Warga</th>
                  <th className="px-4 py-3.5">Metode</th>
                  <th className="px-4 py-3.5">Sumber Kas</th>
                  <th className="px-4 py-3.5 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3EA]">
                {filteredRiwayat.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-10 text-center text-sm text-[#577364]">
                      Belum ada riwayat penarikan tabungan.
                    </td>
                  </tr>
                ) : (
                  filteredRiwayat.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAF7E8]/60">
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-[#FAF7E8] border border-[#E2E6D8] text-xs font-extrabold text-[#0F4C36]">
                          {p.no_penarikan}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#577364]">{formatTanggal(p.tanggal)}</td>
                      <td className="px-4 py-3 font-bold text-[#0F4C36]">
                        {p.nama_warga} <span className="text-xs font-normal text-[#577364]">({p.kode_warga})</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EBF5D6] text-[#0F4C36] text-[11px] font-bold">
                          {p.metode}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#436152]">{p.nama_akun}</td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#F06418]">
                        {formatRupiah(p.nominal_tarik)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Penarikan Dana Per Warga */}
      {tarikTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E2E6D8]"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
                  Penarikan Dana Tabungan
                </h2>
                <p className="text-xs text-[#577364]">
                  {tarikTarget.kode_warga} • {tarikTarget.nama_warga}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTarikTarget(null)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#EBF5D6] border border-[#A3D929] p-3.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F4C36]">Saldo Tersedia</span>
              <span className="font-display text-lg font-extrabold text-emerald-800">
                {formatRupiah(tarikTarget.saldo_bank_sampah)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Tanggal Pencairan</label>
                <input
                  type="date"
                  required
                  value={form.tanggal}
                  onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-xs font-semibold text-[#0F4C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Metode Pencairan</label>
                <select
                  value={form.metode}
                  onChange={(e) => setForm({ ...form, metode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-xs font-semibold text-[#0F4C36] bg-white"
                >
                  <option value="Tunai">Tunai</option>
                  <option value="Transfer">Transfer</option>
                  <option value="Pencairan Tahunan">Pencairan Tahunan</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">Sumber Dompet / Rekening Kas</label>
              <select
                required
                value={form.akun_kas_id}
                onChange={(e) => setForm({ ...form, akun_kas_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-xs font-semibold text-[#0F4C36] bg-white"
              >
                <option value="">-- Pilih Dompet --</option>
                {akun.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#0F4C36]">Nominal Tarik (Rp)</label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, nominal_tarik: String(tarikTarget.saldo_bank_sampah) })}
                  className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-[#F06418] hover:underline"
                >
                  <span>Tarik Semua</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
              <input
                type="number"
                required
                min="1"
                max={tarikTarget.saldo_bank_sampah}
                value={form.nominal_tarik}
                onChange={(e) => setForm({ ...form, nominal_tarik: e.target.value })}
                placeholder="Masukkan nominal..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-extrabold text-[#0F4C36]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">
                Keterangan <span className="font-normal text-[#577364]">(Opsional)</span>
              </label>
              <input
                type="text"
                value={form.keterangan}
                onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                placeholder="Catatan pencairan..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#D6DFC8] text-xs text-[#0F4C36]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTarikTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-[#D6DFC8] text-xs font-bold text-[#436152]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-xs font-extrabold"
              >
                <Banknote className="w-4 h-4" />
                <span>{submitting ? 'Memproses...' : 'Proses Penarikan'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
