import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, AlertTriangle, Scale, Wallet, Save, Recycle } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import KalenderInput from '../../components/KalenderInput';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';

export default function HalamanBsJualPengepul() {
  const [riwayat, setRiwayat] = useState([]);
  const [saldoBankSampah, setSaldoBankSampah] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [tanggal, setTanggal] = useState(todayYmd());
  const [totalBerat, setTotalBerat] = useState('');
  const [totalNominal, setTotalNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rRes, aRes] = await Promise.all([
        api.get('/bank-sampah/jual-pengepul'),
        api.get('/kas/akun'),
      ]);
      setRiwayat(rRes.data?.data || []);
      const allAkun = aRes.data?.data || [];
      const bsSaldo = allAkun
        .filter((a) => (a.unit_usaha ? a.unit_usaha === 'BANK_SAMPAH' : /sampah/i.test(String(a.nama_akun || ''))))
        .reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0);
      setSaldoBankSampah(bsSaldo);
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
    const selisih = totalDiterima - saldoBankSampah;
    return { totalBeratJual, totalDiterima, selisih };
  }, [riwayat, saldoBankSampah]);

  const isSinkron = Math.abs(stats.selisih) < 1;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nominalNum = Number(totalNominal);
    const beratNum = Number(totalBerat || 0);
    if (!nominalNum || nominalNum <= 0) {
      toast.error('Masukkan harga/saldo yang diterima dari pengepul (> 0).');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/bank-sampah/jual-pengepul', {
        tanggal,
        nama_pengepul: 'Pengepul',
        total_berat: beratNum,
        total_nominal: nominalNum,
        keterangan: keterangan.trim(),
      });
      toast.success('Catatan penjualan ke pengepul berhasil disimpan.');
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
              Catatan Jual ke Pengepul
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Pencatatan untuk mencocokkan uang yang diterima dari pengepul dengan saldo Bank Sampah. Tidak menambah saldo dompet otomatis.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/85 hover:bg-white text-[#0F4C36] text-xs font-extrabold shadow-xs transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Dashboard</span>
          </Link>
        </div>
      </div>

      {/* Ringkasan Sinkronisasi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364] flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-emerald-700" />
            Total Berat Terjual
          </p>
          <p className="font-display text-2xl font-extrabold text-[#0F4C36] mt-1">
            {stats.totalBeratJual.toFixed(1)} kg
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364] flex items-center gap-1.5">
            <Recycle className="w-3.5 h-3.5 text-[#F06418]" />
            Diterima dari Pengepul
          </p>
          <p className="font-display text-2xl font-extrabold text-[#F06418] mt-1">
            {formatRupiah(stats.totalDiterima)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364] flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-[#0F4C36]" />
            Saldo Dompet Bank Sampah
          </p>
          <p className="font-display text-2xl font-extrabold text-[#0F4C36] mt-1">
            {formatRupiah(saldoBankSampah)}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-4 ${
            isSinkron
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-amber-50 border-amber-200'
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#577364] flex items-center gap-1.5">
            {isSinkron ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
            )}
            Status Sinkronisasi
          </p>
          <p
            className={`font-display text-xl font-extrabold mt-1 ${
              isSinkron ? 'text-emerald-800' : 'text-amber-800'
            }`}
          >
            {isSinkron ? 'Sinkron ✓' : `${stats.selisih > 0 ? '+' : ''}${formatRupiah(stats.selisih)}`}
          </p>
        </div>
      </div>

      {/* Form Input Sederhana */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-[#E2E6D8] p-5 sm:p-6 shadow-xs space-y-4"
      >
        <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
          Tambah Catatan Jual ke Pengepul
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-sm font-bold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-sm font-bold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
            Catatan <span className="font-normal text-[#577364]">(Opsional)</span>
          </label>
          <textarea
            rows={2}
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="Contoh: Dijual ke Pak Budi, sisa botol kaca belum diangkut..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white font-extrabold text-sm shadow-sm transition-colors"
          >
            <Save className="w-4 h-4 text-[#A3D929]" />
            <span>{submitting ? 'Menyimpan...' : 'Simpan Catatan'}</span>
          </button>
        </div>
      </form>

      {/* Tabel Riwayat */}
      <div className="bg-white rounded-3xl border border-[#E2E6D8] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
            Riwayat Penjualan ke Pengepul
          </h2>
          <span className="text-xs font-bold text-[#577364]">{riwayat.length} catatan</span>
        </div>

        {loading ? (
          <p className="text-xs text-[#577364] py-6 text-center">Memuat data...</p>
        ) : riwayat.length === 0 ? (
          <p className="text-xs text-[#577364] py-8 text-center">
            Belum ada catatan penjualan ke pengepul.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6D8] text-[11px] font-bold uppercase text-[#577364]">
                  <th className="py-2.5 pr-3">Tanggal</th>
                  <th className="py-2.5 pr-3">No. Catatan</th>
                  <th className="py-2.5 pr-3 text-right">Berat</th>
                  <th className="py-2.5 pr-3 text-right">Saldo Diterima</th>
                  <th className="py-2.5">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3EA] text-xs">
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
  );
}
