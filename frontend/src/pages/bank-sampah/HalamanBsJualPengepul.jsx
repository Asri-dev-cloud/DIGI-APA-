import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeftRight, Scale, Save, Recycle, Wallet } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import KalenderInput from '../../components/KalenderInput';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';

export default function HalamanBsJualPengepul() {
  const [riwayat, setRiwayat] = useState([]);
  const [wargaList, setWargaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [tanggal, setTanggal] = useState(todayYmd());
  const [totalBerat, setTotalBerat] = useState('');
  const [totalNominal, setTotalNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rRes, wRes] = await Promise.all([
        api.get('/bank-sampah/jual-pengepul'),
        api.get('/warga'),
      ]);
      setRiwayat(rRes.data?.data || []);
      setWargaList(wRes.data?.data || []);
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
    const totalBeratJual = riwayat.reduce((s, r) => s + Number(r.total_berat || 0), 0);
    const totalDiterima = riwayat.reduce((s, r) => s + Number(r.total_nominal || 0), 0);
    const totalSaldoBankSampah = wargaList.reduce((s, w) => s + Number(w.saldo_bank_sampah || 0), 0);
    const selisih = totalDiterima - totalSaldoBankSampah;
    return { totalBeratJual, totalDiterima, totalSaldoBankSampah, selisih };
  }, [riwayat, wargaList]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nominalNum = Number(totalNominal);
    const beratNum = Number(totalBerat || 0);
    if (!nominalNum || nominalNum <= 0) {
      toast.error('Masukkan harga/saldo yang diterima dari Bank Sampah Bersinar (> 0).');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/bank-sampah/jual-pengepul', {
        tanggal,
        nama_pengepul: 'Bank Sampah Bersinar',
        total_berat: beratNum,
        total_nominal: nominalNum,
        keterangan: keterangan.trim(),
      });
      toast.success('Catatan penjualan ke Bank Sampah Bersinar berhasil disimpan.');
      setTotalBerat('');
      setTotalNominal('');
      setKeterangan('');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-3xl bg-[#A3D929] text-[#0F4C36] p-5 sm:p-6 shadow-sm relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
          style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F4C36]">
              Catatan Jual ke Bank Sampah Bersinar
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Pencatatan untuk mencocokkan uang yang diterima dari Bank Sampah Bersinar dengan saldo Bank Sampah. Tidak menambah saldo dompet otomatis.
            </p>
          </div>
        </div>
      </div>

      {/* Ringkasan — Strip terbuka 4 kolom */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-4 lg:divide-x divide-[#D6DFC8] px-1">
        <div className="lg:pr-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364] flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-emerald-700" />
            Total Berat Terjual
          </p>
          <p className="font-display text-2xl font-extrabold text-[#0F4C36] mt-0.5">
            {stats.totalBeratJual.toFixed(1)} kg
          </p>
        </div>

        <div className="lg:px-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364] flex items-center gap-1.5">
            <Recycle className="w-3.5 h-3.5 text-[#F06418]" />
            Diterima dari Bank Sampah Bersinar
          </p>
          <p className="font-display text-2xl font-extrabold text-[#F06418] mt-0.5">
            {formatRupiah(stats.totalDiterima)}
          </p>
        </div>

        <div className="lg:px-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364] flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-[#0F4C36]" />
            Saldo Bank Sampah (Warga)
          </p>
          <p className="font-display text-2xl font-extrabold text-[#0F4C36] mt-0.5">
            {formatRupiah(stats.totalSaldoBankSampah)}
          </p>
        </div>

        <div className="lg:pl-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364] flex items-center gap-1.5">
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#436152]" />
            Selisih (Penjualan − Saldo)
          </p>
          <p
            className={`font-display text-2xl font-extrabold mt-0.5 ${
              stats.selisih > 0
                ? 'text-emerald-700'
                : stats.selisih < 0
                ? 'text-rose-600'
                : 'text-[#0F4C36]'
            }`}
          >
            {stats.selisih > 0
              ? `+${formatRupiah(stats.selisih)}`
              : stats.selisih < 0
              ? `-${formatRupiah(Math.abs(stats.selisih))}`
              : 'Rp 0'}
          </p>
          <p className="text-[11px] font-semibold text-[#577364] mt-0.5">
            {stats.selisih > 0
              ? 'Penjualan lebih besar dari saldo warga'
              : stats.selisih < 0
              ? 'Penjualan lebih kecil dari saldo warga'
              : 'Sesuai / tidak ada selisih'}
          </p>
        </div>
      </div>

      {/* Form + Riwayat dalam 1 area bersih dengan garis pemisah halus */}
      <div className="border-t border-[#D6DFC8] pt-6 space-y-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
            Tambah Catatan Jual ke Bank Sampah Bersinar
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">Tanggal Jual</label>
              <KalenderInput value={tanggal} onChange={setTanggal} />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">Berapa Kg</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={totalBerat}
                onChange={(e) => setTotalBerat(e.target.value)}
                placeholder="Contoh: 19.5"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-white text-sm font-bold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
                Harga / Saldo Diterima (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={totalNominal}
                onChange={(e) => setTotalNominal(e.target.value)}
                placeholder="Contoh: 45000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-white text-sm font-bold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="flex-1">
              <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
                Catatan <span className="font-normal text-[#577364]">(Opsional)</span>
              </label>
              <input
                type="text"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Contoh: Dijual ke Pak Budi, sisa botol kaca belum diangkut..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-white text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white font-extrabold text-sm shadow-sm transition-colors shrink-0"
            >
              <Save className="w-4 h-4 text-[#A3D929]" />
              <span>{submitting ? 'Menyimpan...' : 'Simpan Catatan'}</span>
            </button>
          </div>
        </form>

        {/* Tabel Riwayat */}
        <div className="border-t border-[#D6DFC8] pt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
              Riwayat Penjualan ke Bank Sampah Bersinar
            </h2>
            <span className="text-xs font-bold text-[#577364]">{riwayat.length} catatan</span>
          </div>

          {loading ? (
            <p className="text-xs text-[#577364] py-6 text-center">Memuat data...</p>
          ) : riwayat.length === 0 ? (
            <p className="text-xs text-[#577364] py-8 text-center">
              Belum ada catatan penjualan ke Bank Sampah Bersinar.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D6DFC8] text-[11px] font-bold uppercase text-[#577364]">
                    <th className="py-2.5 pr-3">Tanggal</th>
                    <th className="py-2.5 pr-3">No. Catatan</th>
                    <th className="py-2.5 pr-3 text-right">Berat</th>
                    <th className="py-2.5 pr-3 text-right">Saldo Diterima</th>
                    <th className="py-2.5">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6D8] text-xs">
                  {riwayat.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-3 whitespace-nowrap text-[#0F4C36] font-semibold">
                        {formatTanggal(r.tanggal)}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap font-mono text-[11px] text-[#577364]">
                        {r.no_transaksi}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap text-right font-bold text-[#0F4C36]">
                        {Number(r.total_berat || 0).toFixed(2)} kg
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap text-right font-extrabold text-[#F06418]">
                        {formatRupiah(r.total_nominal)}
                      </td>
                      <td className="py-3 text-[#577364]">
                        {r.keterangan || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
