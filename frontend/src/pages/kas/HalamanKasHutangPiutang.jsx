import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Banknote, MessageCircle } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import { buildWhatsAppUrl, isMobileDevice } from '../../lib/whatsapp';
import FilterDropdown from '../../components/FilterDropdown';
import MobileScrollHint from '../../components/MobileScrollHint';

export default function HalamanKasHutangPiutang() {
  const [rows, setRows] = useState([]);
  const [kontak, setKontak] = useState([]);
  const [akun, setAkun] = useState([]);
  const [filterJenis, setFilterJenis] = useState('');
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    jenis: 'PIUTANG',
    kontak_id: '',
    tanggal: todayYmd(),
    jatuh_tempo: '',
    total_nominal: '',
    keterangan: '',
  });

  const [bayarTarget, setBayarTarget] = useState(null);
  const [bayarForm, setBayarForm] = useState({ nominal: '', akun_id: '', tanggal: todayYmd(), keterangan: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [hpRes, kRes, aRes] = await Promise.all([
        api.get('/kas/hutang-piutang', { params: filterJenis ? { jenis: filterJenis } : {} }),
        api.get('/kontak'),
        api.get('/kas/akun'),
      ]);
      setRows(hpRes.data?.data || []);
      setKontak(kRes.data?.data || []);
      setAkun(aRes.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filterJenis]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/kas/hutang-piutang', {
        ...form,
        kontak_id: Number(form.kontak_id),
        total_nominal: Number(form.total_nominal),
      });
      toast.success('Catatan hutang/piutang berhasil dibuat.');
      setShowCreate(false);
      setForm({ jenis: 'PIUTANG', kontak_id: '', tanggal: todayYmd(), jatuh_tempo: '', total_nominal: '', keterangan: '' });
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleBayar = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/kas/hutang-piutang/${bayarTarget.id}/bayar`, {
        nominal: Number(bayarForm.nominal),
        akun_id: Number(bayarForm.akun_id),
        tanggal: bayarForm.tanggal,
        keterangan: bayarForm.keterangan,
      });
      toast.success('Pembayaran cicilan/pelunasan berhasil dicatat ke Kas!');
      setBayarTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const totalHutang = rows.filter((r) => r.jenis === 'HUTANG' && r.status !== 'LUNAS').reduce((s, r) => s + Number(r.sisa_nominal), 0);
  const totalPiutang = rows.filter((r) => r.jenis === 'PIUTANG' && r.status !== 'LUNAS').reduce((s, r) => s + Number(r.sisa_nominal), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C36] tracking-tight">
            Hutang &amp; Piutang
          </h1>
          <p className="text-xs sm:text-sm text-[#436152]">
            Kelola kewajiban ke supplier dan tagihan ke warga/pembeli (termasuk kasbon POS &amp; pesanan).
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Catat Hutang / Piutang
        </button>
      </div>

      {/* Ringkasan Garis (Tanpa Kotak) */}
      <div className="grid grid-cols-2 gap-4 py-3.5 border-y border-[#D6DFC8]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Total Sisa Hutang Bumi Hade</p>
          <p className="font-display text-xl sm:text-2xl font-extrabold text-rose-700 mt-0.5">{formatRupiah(totalHutang)}</p>
        </div>
        <div className="border-l border-[#D6DFC8] pl-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Total Sisa Piutang (Tagihan Masuk)</p>
          <p className="font-display text-xl sm:text-2xl font-extrabold text-amber-700 mt-0.5">{formatRupiah(totalPiutang)}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <FilterDropdown
          label="Filter"
          activeCount={filterJenis ? 1 : 0}
          onReset={() => setFilterJenis('')}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
              Jenis Catatan
            </p>
            <div className="flex flex-col gap-1.5">
              {[
                { k: '', l: 'Semua' },
                { k: 'PIUTANG', l: 'Piutang (Tagihan)' },
                { k: 'HUTANG', l: 'Hutang (Kewajiban)' },
              ].map((t) => (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => setFilterJenis(t.k)}
                  className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    filterJenis === t.k
                      ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                      : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                  }`}
                >
                  {t.l}
                </button>
              ))}
            </div>
          </div>
        </FilterDropdown>
        <span className="text-xs font-semibold text-[#577364]">
          {filterJenis === 'PIUTANG' ? 'Piutang (Tagihan)' : filterJenis === 'HUTANG' ? 'Hutang (Kewajiban)' : 'Semua Catatan'}
        </span>
      </div>

      {/* Open Table (Tanpa Kotak Pembungkus) */}
      <MobileScrollHint className="rounded-xl border border-pink-100" />
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-[11px] font-extrabold uppercase tracking-wider text-[#577364] border-b-2 border-[#D6DFC8] whitespace-nowrap">
            <tr>
              <th className="py-3 pr-3">Jenis</th>
              <th className="py-3 px-3">Kontak</th>
              <th className="py-3 px-3">Tanggal / Tempo</th>
              <th className="py-3 px-3">Keterangan</th>
              <th className="py-3 px-3 text-right">Total</th>
              <th className="py-3 px-3 text-right">Sisa</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 pl-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8D6]">
            {loading ? (
              <tr><td colSpan="8" className="py-10 text-center text-[#577364]">Memuat data...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan="8" className="py-10 text-center text-[#577364]">Belum ada catatan hutang/piutang.</td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="hover:bg-white/60">
                  <td className="py-3.5 pr-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        r.jenis === 'HUTANG' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.jenis}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 font-bold text-[#0F4C36]">{r.nama_kontak}</td>
                  <td className="py-3.5 px-3 text-xs text-[#436152]">
                    <p>{formatTanggal(r.tanggal)}</p>
                    {r.jatuh_tempo && <p className="text-rose-600">Tempo: {formatTanggal(r.jatuh_tempo)}</p>}
                  </td>
                  <td className="py-3.5 px-3 text-xs text-[#436152]">
                    <p>{r.keterangan || '-'}</p>
                    <span className="text-[10px] font-bold text-[#577364]">{r.sumber_modul}</span>
                  </td>
                  <td className="py-3.5 px-3 text-right font-semibold text-[#436152]">{formatRupiah(r.total_nominal)}</td>
                  <td className="py-3.5 px-3 text-right font-extrabold text-[#0F4C36]">{formatRupiah(r.sisa_nominal)}</td>
                  <td className="py-3.5 px-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        r.status === 'LUNAS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : r.status === 'CICILAN'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-white text-[#436152] border border-[#D6DFC8]'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3.5 pl-3 text-right">
                    {r.status !== 'LUNAS' && (
                      <div className="inline-flex items-center gap-1.5">
                        {r.no_hp_kontak && (
                          <a
                            href={buildWhatsAppUrl(
                              r.no_hp_kontak,
                              [
                                `🙏 *PENGINGAT TAGIHAN SAKUBUMI RW 11*`,
                                `_Bumi Hade RW 11_`,
                                ``,
                                `Halo Bapak/Ibu *${r.nama_kontak}* 👋`,
                                `Izin menginformasikan catatan ${r.jenis === 'HUTANG' ? 'hutang' : 'tagihan/piutang'} Anda:`,
                                ``,
                                `📅 Tanggal: ${formatTanggal(r.tanggal)}`,
                                r.keterangan ? `📝 Keterangan: ${r.keterangan}` : null,
                                `💰 Sisa Tagihan: *${formatRupiah(r.sisa_nominal)}*`,
                                ``,
                                `Terima kasih banyak atas perhatian dan kerja samanya! 😊🌱`,
                              ]
                                .filter(Boolean)
                                .join('\n')
                            )}
                            target={isMobileDevice() ? undefined : '_blank'}
                            rel={isMobileDevice() ? undefined : 'noopener noreferrer'}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                            title="Kirim Pengingat WA"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WA
                          </a>
                        )}
                        <button
                          onClick={() => {
                            setBayarTarget(r);
                            setBayarForm({
                              nominal: r.sisa_nominal,
                              akun_id: akun[0]?.id || '',
                              tanggal: todayYmd(),
                              keterangan: '',
                            });
                          }}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-bold"
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          Bayar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Create */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Catat Hutang / Piutang</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jenis</label>
                <select
                  value={form.jenis}
                  onChange={(e) => setForm({ ...form, jenis: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                >
                  <option value="PIUTANG">PIUTANG (Tagihan)</option>
                  <option value="HUTANG">HUTANG (Kewajiban)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={form.tanggal}
                  onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kontak Terkait</label>
              <select
                required
                value={form.kontak_id}
                onChange={(e) => setForm({ ...form, kontak_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">-- Pilih Kontak --</option>
                {kontak.map((k) => (
                  <option key={k.id} value={k.id}>{k.nama} ({k.tipe_kontak})</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nominal (Rp)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={form.total_nominal}
                  onChange={(e) => setForm({ ...form, total_nominal: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jatuh Tempo</label>
                <input
                  type="date"
                  value={form.jatuh_tempo}
                  onChange={(e) => setForm({ ...form, jatuh_tempo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Keterangan</label>
              <textarea
                rows={2}
                value={form.keterangan}
                onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Bayar */}
      {bayarTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleBayar} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">
              {bayarTarget.jenis === 'HUTANG' ? 'Bayar Hutang' : 'Terima Pembayaran Piutang'}
            </h2>
            <p className="text-xs text-slate-600">
              {bayarTarget.nama_kontak} • Sisa: <span className="font-bold text-rose-600">{formatRupiah(bayarTarget.sisa_nominal)}</span>
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                required
                value={bayarForm.tanggal}
                onChange={(e) => setBayarForm({ ...bayarForm, tanggal: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dompet / Rekening</label>
              <select
                required
                value={bayarForm.akun_id}
                onChange={(e) => setBayarForm({ ...bayarForm, akun_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">-- Pilih Dompet --</option>
                {akun
                  .filter((a) => {
                    const isMartOnly = bayarTarget?.sumber_modul === 'PESANAN' || bayarTarget?.sumber_modul === 'POS_PANEN';
                    if (!isMartOnly) return true;
                    return a.unit_usaha ? a.unit_usaha === 'MART' : !/sampah/i.test(String(a.nama_akun || ''));
                  })
                  .map((a) => (
                    <option key={a.id} value={a.id}>{a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})</option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nominal Bayar (Rp)</label>
              <input
                type="number"
                required
                min="1"
                max={bayarTarget.sisa_nominal}
                value={bayarForm.nominal}
                onChange={(e) => setBayarForm({ ...bayarForm, nominal: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBayarTarget(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Proses Pembayaran
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
