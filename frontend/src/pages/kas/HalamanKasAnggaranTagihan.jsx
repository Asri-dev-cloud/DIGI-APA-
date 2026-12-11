import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2, CheckCircle2, Banknote, CalendarClock, PiggyBank } from 'lucide-react';
import { api, formatBulanTahun, formatRupiah, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import FilterDropdown from '../../components/FilterDropdown';

export default function HalamanKasAnggaranTagihan() {
  const [periode, setPeriode] = useState(todayYmd().slice(0, 7));
  const [viewFilter, setViewFilter] = useState('ALL');
  const [anggaran, setAnggaran] = useState([]);
  const [tagihan, setTagihan] = useState([]);
  const [akun, setAkun] = useState([]);

  const [showModalAnggaran, setShowModalAnggaran] = useState(false);
  const [formAnggaran, setFormAnggaran] = useState({ kategori_kas: '', batas_anggaran: '' });

  const [showModalTagihan, setShowModalTagihan] = useState(false);
  const [formTagihan, setFormTagihan] = useState({
    nama_tagihan: '',
    kategori_kas: 'Listrik & Air',
    nominal_estimasi: '',
    tanggal_jatuh_tempo: 15,
  });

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
      setShowModalAnggaran(false);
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
      setShowModalTagihan(false);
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

  const totalAnggaran = anggaran.reduce((s, a) => s + Number(a.batas_anggaran || 0), 0);
  const totalTerpakai = anggaran.reduce((s, a) => s + Number(a.terpakai || 0), 0);
  const tagihanBelumBayar = tagihan.filter((t) => t.status_bulan_ini !== 'SUDAH_BAYAR');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C36] tracking-tight">
            Anggaran &amp; Tagihan Rutin
          </h1>
          <p className="text-xs sm:text-sm text-[#436152]">
            Pantau realisasi anggaran pengeluaran bulanan dan bayar tagihan rutin operasional.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowModalAnggaran(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Atur Anggaran</span>
          </button>
          <button
            type="button"
            onClick={() => setShowModalTagihan(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#D6DFC8] hover:bg-[#EFEAD2] text-[#0F4C36] text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4 text-[#F06418]" />
            <span>Tambah Tagihan</span>
          </button>
        </div>
      </div>

      {/* Ringkasan Garis (Tanpa Kotak) */}
      <div className="grid grid-cols-3 gap-4 py-3.5 border-y border-[#D6DFC8]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364]">Total Anggaran</p>
          <p className="font-display text-base sm:text-xl font-extrabold text-[#0F4C36] mt-0.5">
            {formatRupiah(totalAnggaran)}
          </p>
        </div>
        <div className="border-l border-[#D6DFC8] pl-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364]">Realisasi Terpakai</p>
          <p className="font-display text-base sm:text-xl font-extrabold text-[#F06418] mt-0.5">
            {formatRupiah(totalTerpakai)}
          </p>
        </div>
        <div className="border-l border-[#D6DFC8] pl-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364]">Tagihan Belum Bayar</p>
          <p className="font-display text-base sm:text-xl font-extrabold text-rose-600 mt-0.5">
            {tagihanBelumBayar.length} <span className="text-xs font-semibold text-[#577364]">tagihan</span>
          </p>
        </div>
      </div>

      {/* Filter Pink */}
      <div className="flex flex-wrap items-center gap-3">
        <FilterDropdown
          label="Filter"
          activeCount={viewFilter !== 'ALL' ? 1 : 0}
          onReset={() => setViewFilter('ALL')}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
              Tampilan Bagian
            </p>
            <div className="flex flex-col gap-1.5">
              {[
                { key: 'ALL', label: 'Semua (Anggaran & Tagihan)' },
                { key: 'ANGGARAN', label: 'Anggaran Bulanan Saja' },
                { key: 'TAGIHAN', label: 'Tagihan Rutin Saja' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setViewFilter(opt.key)}
                  className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    viewFilter === opt.key
                      ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                      : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1">
              Periode Bulan
            </label>
            <input
              type="month"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs font-semibold text-pink-900 focus:outline-none focus:border-pink-500"
            />
          </div>
        </FilterDropdown>

        <span className="text-xs font-semibold text-[#577364]">
          Periode: <strong className="text-[#0F4C36]">{formatBulanTahun(periode)}</strong>
          {viewFilter !== 'ALL' ? ` • ${viewFilter === 'ANGGARAN' ? 'Anggaran Bulanan' : 'Tagihan Rutin'}` : ''}
        </span>
      </div>

      {/* Konten Utama: 2 Kolom Rapi di Desktop */}
      <div className={`grid grid-cols-1 ${viewFilter === 'ALL' ? 'lg:grid-cols-12 gap-8' : ''} pt-2`}>
        {/* Bagian 1: Anggaran Pengeluaran Bulanan */}
        {(viewFilter === 'ALL' || viewFilter === 'ANGGARAN') && (
          <div className={`${viewFilter === 'ALL' ? 'lg:col-span-6' : ''} space-y-3`}>
            <div className="flex items-center justify-between border-b border-[#D6DFC8] pb-2.5">
              <div className="flex items-center gap-2">
                <PiggyBank className="w-4 h-4 text-[#F06418]" />
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                  Anggaran Pengeluaran ({formatBulanTahun(periode)})
                </h2>
              </div>
              <span className="text-xs font-bold text-[#577364]">{anggaran.length} pos</span>
            </div>

            <div className="divide-y divide-[#E2E8D6]">
              {anggaran.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm text-[#577364]">Belum ada anggaran di periode {formatBulanTahun(periode)}.</p>
                  <button
                    type="button"
                    onClick={() => setShowModalAnggaran(true)}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#F06418] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Atur Anggaran Sekarang
                  </button>
                </div>
              ) : (
                anggaran.map((a) => (
                  <div key={a.id} className="py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#0F4C36] text-sm">{a.kategori_kas}</p>
                        <p className="text-xs text-[#577364]">
                          Terpakai {formatRupiah(a.terpakai)} dari {formatRupiah(a.batas_anggaran)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-extrabold ${a.persentase > 100 ? 'text-rose-600' : 'text-[#0F4C36]'}`}>
                          {a.persentase}%
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnggaran(a.id)}
                          title="Hapus Anggaran"
                          className="p-1.5 rounded-full text-[#577364] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-white border border-[#D6DFC8] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          a.persentase > 100 ? 'bg-rose-500' : a.persentase >= 80 ? 'bg-[#F06418]' : 'bg-[#A3D929]'
                        }`}
                        style={{ width: `${Math.min(100, a.persentase)}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Bagian 2: Tagihan Rutin Bulanan */}
        {(viewFilter === 'ALL' || viewFilter === 'TAGIHAN') && (
          <div
            className={`${
              viewFilter === 'ALL' ? 'lg:col-span-6 lg:border-l lg:border-[#D6DFC8] lg:pl-8' : ''
            } space-y-3`}
          >
            <div className="flex items-center justify-between border-b border-[#D6DFC8] pb-2.5">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#F06418]" />
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                  Tagihan Rutin Bulanan
                </h2>
              </div>
              <span className="text-xs font-bold text-[#577364]">{tagihan.length} tagihan</span>
            </div>

            <div className="divide-y divide-[#E2E8D6]">
              {tagihan.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm text-[#577364]">Belum ada daftar tagihan rutin.</p>
                  <button
                    type="button"
                    onClick={() => setShowModalTagihan(true)}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#F06418] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Tagihan Rutin
                  </button>
                </div>
              ) : (
                tagihan.map((t) => (
                  <div key={t.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#0F4C36] text-sm">{t.nama_tagihan}</p>
                      <p className="text-xs text-[#577364] mt-0.5">
                        {t.kategori_kas} • Jatuh Tempo Tgl {t.tanggal_jatuh_tempo} •{' '}
                        <strong className="text-[#0F4C36]">{formatRupiah(t.nominal_estimasi)}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {t.status_bulan_ini === 'SUDAH_BAYAR' ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          SUDAH BAYAR
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setBayarTarget(t);
                            setBayarForm({
                              akun_id: akun[0]?.id || '',
                              nominal_aktual: t.nominal_estimasi,
                              tanggal: todayYmd(),
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold shadow-xs transition-colors"
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          Bayar
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal Atur Anggaran */}
      {showModalAnggaran && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form onSubmit={handleSaveAnggaran} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
              Atur Anggaran ({formatBulanTahun(periode)})
            </h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kategori Kas</label>
              <input
                type="text"
                required
                value={formAnggaran.kategori_kas}
                onChange={(e) => setFormAnggaran({ ...formAnggaran, kategori_kas: e.target.value })}
                placeholder="Contoh: Beli Bibit/Pakan Lele"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Batas Anggaran (Rp)</label>
              <input
                type="number"
                required
                min="1"
                value={formAnggaran.batas_anggaran}
                onChange={(e) => setFormAnggaran({ ...formAnggaran, batas_anggaran: e.target.value })}
                placeholder="Contoh: 500000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModalAnggaran(false)}
                className="px-4 py-2 rounded-full border border-[#D6DFC8] text-xs font-bold text-[#436152]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold"
              >
                Simpan Anggaran
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Tambah Tagihan Rutin */}
      {showModalTagihan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form onSubmit={handleCreateTagihan} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
              Tambah Tagihan Rutin Bulanan
            </h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Tagihan</label>
              <input
                type="text"
                required
                value={formTagihan.nama_tagihan}
                onChange={(e) => setFormTagihan({ ...formTagihan, nama_tagihan: e.target.value })}
                placeholder="Contoh: Internet Posko Bumi Hade"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kategori Kas</label>
                <input
                  type="text"
                  required
                  value={formTagihan.kategori_kas}
                  onChange={(e) => setFormTagihan({ ...formTagihan, kategori_kas: e.target.value })}
                  placeholder="Listrik & Air"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jatuh Tempo (Tgl)</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="31"
                  value={formTagihan.tanggal_jatuh_tempo}
                  onChange={(e) => setFormTagihan({ ...formTagihan, tanggal_jatuh_tempo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Estimasi Nominal (Rp)</label>
              <input
                type="number"
                required
                min="1"
                value={formTagihan.nominal_estimasi}
                onChange={(e) => setFormTagihan({ ...formTagihan, nominal_estimasi: e.target.value })}
                placeholder="Contoh: 250000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModalTagihan(false)}
                className="px-4 py-2 rounded-full border border-[#D6DFC8] text-xs font-bold text-[#436152]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold"
              >
                Simpan Tagihan
              </button>
            </div>
          </form>
        </div>
      )}

      {bayarTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form onSubmit={handleBayarTagihan} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">Bayar Tagihan Rutin</h2>
            <p className="text-xs text-[#436152] font-semibold">{bayarTarget.nama_tagihan}</p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dompet / Rekening Pembayar</label>
              <select
                required
                value={bayarForm.akun_id}
                onChange={(e) => setBayarForm({ ...bayarForm, akun_id: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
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
                className="w-full px-3 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBayarTarget(null)} className="px-4 py-2 rounded-full border border-[#D6DFC8] text-xs font-bold text-[#436152]">
                Batal
              </button>
              <button type="submit" className="px-5 py-2 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold">
                Bayar Sekarang
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
