import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Search, Scale, Users, CalendarClock, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import { useAutoSync } from '../../hooks/useAutoSync';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../../components/FilterDropdown';
import KalenderInput from '../../components/KalenderInput';
import MobileScrollHint from '../../components/MobileScrollHint';

export default function HalamanBsPenarikan() {
  const [warga, setWarga] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [saldoFilter, setSaldoFilter] = useState('ALL'); // ALL | ADA_SALDO | KOSONG

  // Modal Bagi Saldo Akhir Tahun
  const [showBagiModal, setShowBagiModal] = useState(false);
  const [excludedIds, setExcludedIds] = useState([]);
  const [modalSearch, setModalSearch] = useState('');
  const [bagiTanggal, setBagiTanggal] = useState(todayYmd());
  const [bagiKeterangan, setBagiKeterangan] = useState('');
  const [submittingBagi, setSubmittingBagi] = useState(false);

  const loadAll = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const wRes = await api.get('/warga', { params: { aktif: 'true' } });
      setWarga(wRes.data?.data || []);
    } catch (err) {
      if (!silent) toast.error(getApiErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useAutoSync(() => loadAll({ silent: true }), 15000);

  const stats = useMemo(() => {
    const totalWarga = warga.length;
    const totalSaldo = warga.reduce((s, w) => s + Number(w.saldo_bank_sampah || 0), 0);
    return { totalWarga, totalSaldo };
  }, [warga]);

  const wargaBersaldo = useMemo(
    () => warga.filter((w) => Number(w.saldo_bank_sampah || 0) > 0),
    [warga]
  );

  const bagiSummary = useMemo(() => {
    const exSet = new Set(excludedIds);
    let countBagikan = 0;
    let nominalBagikan = 0;
    let countKecuali = 0;
    let nominalKecuali = 0;
    for (const w of wargaBersaldo) {
      const s = Number(w.saldo_bank_sampah || 0);
      if (exSet.has(w.id)) {
        countKecuali += 1;
        nominalKecuali += s;
      } else {
        countBagikan += 1;
        nominalBagikan += s;
      }
    }
    return { countBagikan, nominalBagikan, countKecuali, nominalKecuali };
  }, [wargaBersaldo, excludedIds]);

  const filteredModalWarga = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    if (!q) return wargaBersaldo;
    return wargaBersaldo.filter(
      (w) =>
        String(w.nama_warga || '').toLowerCase().includes(q) ||
        String(w.kode_warga || '').toLowerCase().includes(q) ||
        String(w.alamat_blok || '').toLowerCase().includes(q)
    );
  }, [wargaBersaldo, modalSearch]);

  const toggleExclude = (id) => {
    setExcludedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openBagiModal = () => {
    setExcludedIds([]);
    setModalSearch('');
    setBagiTanggal(todayYmd());
    setBagiKeterangan('');
    setShowBagiModal(true);
  };

  const handleConfirmBagiSaldo = async (e) => {
    e.preventDefault();
    if (submittingBagi) return;
    if (bagiSummary.countBagikan === 0) {
      toast.error('Minimal harus ada 1 warga yang dibagikan saldonya.');
      return;
    }
    setSubmittingBagi(true);
    try {
      const res = await api.post('/bank-sampah/bagi-saldo-akhir-tahun', {
        excluded_warga_ids: excludedIds,
        tanggal: bagiTanggal,
        keterangan: bagiKeterangan.trim(),
      });
      toast.success(
        res.data?.message ||
          'Saldo warga berhasil dihapus dan otomatis dicatat ke Kas Keluar.'
      );
      setShowBagiModal(false);
      await loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal memproses pembagian saldo akhir tahun.'));
    } finally {
      setSubmittingBagi(false);
    }
  };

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
              Saldo Tabungan Warga
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Pantau info saldo tabungan Bank Sampah per warga secara transparan.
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

      {/* Info Pembagian Saldo Akhir Tahun + Aksi Hapus Saldo Otomatis ke Kas Keluar */}
      <div className="rounded-2xl bg-[#FAF7E8] border border-[#D6DFC8] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#0F4C36] text-[#A3D929] flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="font-display text-sm sm:text-base font-extrabold text-[#0F4C36]">
              Apakah hari ini sudah akhir tahun, dan saldo sudah dibagikan ke warga?
            </p>
            <p className="text-xs text-[#436152] leading-relaxed">
              Jika sudah dibagikan, admin dapat langsung menghapus saldo warga menjadi Rp 0 dan otomatis mencatat totalnya ke{' '}
              <Link to="/kas/transaksi" className="font-extrabold text-[#F06418] underline underline-offset-2">
                Kas Keluar
              </Link>
              {' '}(bisa mengecualikan warga tertentu yang tetap ingin menabung).
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading || wargaBersaldo.length === 0}
          onClick={openBagiModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-extrabold shadow-sm transition-colors shrink-0 self-start sm:self-center"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Hapus Saldo &amp; Catat Kas Keluar</span>
        </button>
      </div>

      {/* Clean Open Stats Strip */}
      <div className="grid grid-cols-2 divide-x divide-[#D6DFC8] px-1">
        <div className="pr-4">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Warga Aktif</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#0F4C36]">{stats.totalWarga}</p>
        </div>
        <div className="pl-4 sm:pl-6">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Saldo Tabungan Warga</p>
          <p className="font-display text-base sm:text-2xl font-extrabold text-emerald-700">{formatRupiah(stats.totalSaldo)}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#577364] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, kode warga, atau blok..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            />
          </div>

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
        </div>
      </div>

      {/* INFO SALDO TABUNGAN PER WARGA */}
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
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3EA]">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-4 py-10 text-center text-sm text-[#577364]">
                    Memuat data saldo tabungan warga...
                  </td>
                </tr>
              ) : filteredWarga.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-12 text-center space-y-2">
                    <Users className="w-9 h-9 text-[#96AA9E] mx-auto" />
                    <p className="text-sm font-semibold text-[#577364]">Tidak ada data warga yang cocok.</p>
                  </td>
                </tr>
              ) : (
                filteredWarga.map((w) => {
                  const saldo = Number(w.saldo_bank_sampah || 0);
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
                        <span className={`font-display text-sm font-extrabold ${saldo > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>
                          {formatRupiah(saldo)}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Konfirmasi Pembagian Saldo Akhir Tahun + Pengecualian Warga */}
      {showBagiModal && (
        <div className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl border border-[#E2E6D8] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-[#E2E6D8] flex items-center justify-between bg-[#FAF7E8] shrink-0">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="w-5 h-5 text-[#0F4C36]" />
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                    Hapus Saldo Akhir Tahun &amp; Catat Kas Keluar
                  </h2>
                  <p className="text-[11px] text-[#577364]">
                    Saldo warga terpilih otomatis menjadi Rp 0 dan tercatat di Kas Keluar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submittingBagi}
                onClick={() => setShowBagiModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-white hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmBagiSaldo} className="p-5 space-y-4 overflow-y-auto">
              {/* Ringkasan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#EBF5D6] border border-[#A3D929] p-3.5">
                  <p className="text-[11px] font-bold text-[#436152]">
                    Akan Dibagikan &amp; Di-0-kan ({bagiSummary.countBagikan} warga)
                  </p>
                  <p className="font-display text-xl font-extrabold text-[#0F4C36] mt-0.5">
                    {formatRupiah(bagiSummary.nominalBagikan)}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-800 mt-0.5">
                    Otomatis dicatat sebagai Kas Keluar
                  </p>
                </div>

                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
                  <p className="text-[11px] font-bold text-amber-900">
                    Dikecualikan / Tetap Ditabung ({bagiSummary.countKecuali} warga)
                  </p>
                  <p className="font-display text-xl font-extrabold text-amber-800 mt-0.5">
                    {formatRupiah(bagiSummary.nominalKecuali)}
                  </p>
                  <p className="text-[10px] font-semibold text-amber-800/80 mt-0.5">
                    Saldo warga ini tidak berubah (tetap tersimpan)
                  </p>
                </div>
              </div>

              {/* Pengecualian Warga */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-[#0F4C36] flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-[#F06418]" />
                    <span>Pilih Pengecualian (Centang jika tetap ditabung):</span>
                  </label>
                  <input
                    type="text"
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    placeholder="Cari nama/kode warga..."
                    className="px-3 py-1.5 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36] sm:w-52"
                  />
                </div>

                <div className="border border-[#E2E6D8] rounded-2xl divide-y divide-[#F1F3EA] max-h-52 overflow-y-auto">
                  {filteredModalWarga.map((w) => {
                    const isExcluded = excludedIds.includes(w.id);
                    return (
                      <label
                        key={w.id}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                          isExcluded ? 'bg-amber-50/70' : 'hover:bg-[#FAF7E8]/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={isExcluded}
                            onChange={() => toggleExclude(w.id)}
                            className="w-4 h-4 rounded accent-[#F06418] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#0F4C36] truncate">
                              {w.nama_warga}{' '}
                              <span className="font-mono text-[10px] font-bold text-[#577364]">
                                ({w.kode_warga})
                              </span>
                            </p>
                            <p className="text-[10px] text-[#577364]">
                              {isExcluded ? 'Dikecualikan — saldo tetap ditabung' : 'Saldo akan dibagikan & menjadi Rp 0'}
                            </p>
                          </div>
                        </div>
                        <span className={`text-xs font-extrabold shrink-0 ${isExcluded ? 'text-amber-700' : 'text-emerald-700'}`}>
                          {formatRupiah(w.saldo_bank_sampah)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Tanggal & Catatan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F4C36] mb-1">Tanggal Kas Keluar</label>
                  <KalenderInput value={bagiTanggal} onChange={setBagiTanggal} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F4C36] mb-1">
                    Catatan <span className="font-normal text-[#577364]">(Opsional)</span>
                  </label>
                  <input
                    type="text"
                    value={bagiKeterangan}
                    onChange={(e) => setBagiKeterangan(e.target.value)}
                    placeholder="Contoh: Pembagian tabungan akhir tahun 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submittingBagi}
                  onClick={() => setShowBagiModal(false)}
                  className="px-5 py-2.5 rounded-full bg-[#FAF7E8] hover:bg-[#EFEAD2] border border-[#D6DFC8] text-xs font-extrabold text-[#0F4C36] transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingBagi || bagiSummary.countBagikan === 0}
                  className="px-6 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition-colors"
                >
                  {submittingBagi
                    ? 'Memproses...'
                    : `Konfirmasi Hapus Saldo (${bagiSummary.countBagikan} Warga)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
