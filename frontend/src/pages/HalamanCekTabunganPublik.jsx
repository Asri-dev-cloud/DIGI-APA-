import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Recycle, Search, ArrowLeft, Wallet, Scale, History, Tags, Banknote } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage } from '../lib/klienApi';

export default function HalamanCekTabunganPublik() {
  const [kodeWarga, setKodeWarga] = useState('');
  const [last4Hp, setLast4Hp] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasil, setHasil] = useState(null);
  const [hargaSampah, setHargaSampah] = useState([]);
  const [tab, setTab] = useState('setoran');

  useEffect(() => {
    api
      .get('/public/harga-sampah')
      .then((res) => setHargaSampah(res.data?.data || []))
      .catch(() => {});
  }, []);

  const handleCek = async (e) => {
    e.preventDefault();
    if (!kodeWarga.trim() || last4Hp.trim().length !== 4) {
      toast.error('Masukkan Kode Warga (misal BH-001) dan 4 digit terakhir No. HP.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/public/cek-tabungan', {
        kode_warga: kodeWarga.trim().toUpperCase(),
        last4_hp: last4Hp.trim(),
      });
      setHasil(res.data?.data);
      if (res.data?.data?.daftar_harga_sampah) {
        setHargaSampah(res.data.data.daftar_harga_sampah);
      }
      toast.success('Data tabungan warga ditemukan.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal mengecek tabungan warga.'));
      setHasil(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-emerald-900 text-white py-5 px-4 sm:px-6 shadow-md">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
              <Recycle className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg leading-tight">Portal Tabungan Bank Sampah Bumi Hade</h1>
              <p className="text-xs text-emerald-200">Cek saldo tabungan, riwayat setoran & daftar harga sampah terpilah</p>
            </div>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-800 hover:bg-emerald-700 px-3.5 py-2 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Login Pengurus
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Form Cek */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-1">Cek Tabungan Warga</h2>
          <p className="text-xs text-slate-500 mb-4">
            Contoh uji coba: Kode Warga <code className="font-bold text-emerald-700">BH-001</code>, 4 digit terakhir HP{' '}
            <code className="font-bold text-emerald-700">7801</code>
          </p>
          <form onSubmit={handleCek} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={kodeWarga}
              onChange={(e) => setKodeWarga(e.target.value.toUpperCase())}
              placeholder="Kode Warga (cth: BH-001)"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              type="text"
              maxLength={4}
              value={last4Hp}
              onChange={(e) => setLast4Hp(e.target.value.replace(/\D/g, ''))}
              placeholder="4 Digit Terakhir No. HP"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-sm transition-colors"
            >
              <Search className="w-4 h-4" />
              {loading ? 'Mencari...' : 'Cek Saldo Saya'}
            </button>
          </form>
        </div>

        {/* Hasil Warga */}
        {hasil && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-emerald-700 text-white rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-emerald-200 text-xs font-semibold mb-1">
                  <span>Saldo Tabungan Saat Ini</span>
                  <Wallet className="w-4 h-4" />
                </div>
                <p className="text-2xl font-extrabold">{formatRupiah(hasil.warga.saldo_bank_sampah)}</p>
                <p className="text-xs text-emerald-200 mt-1">
                  {hasil.warga.nama_warga} ({hasil.warga.kode_warga})
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                  <span>Total Sampah Disetor</span>
                  <Scale className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-extrabold text-slate-900">{hasil.warga.total_berat_disetor} kg/L</p>
                <p className="text-xs text-slate-500 mt-1">{hasil.warga.jumlah_setoran} kali penyetoran</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                  <span>Alamat / Blok</span>
                  <Recycle className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-lg font-bold text-slate-900 mt-1">{hasil.warga.alamat_blok || '-'}</p>
                <p className="text-xs text-emerald-700 mt-1 font-medium">Murni Tabungan Warga</p>
              </div>
            </div>

            {/* Tabs Riwayat */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="flex border-b border-slate-200">
                <button
                  onClick={() => setTab('setoran')}
                  className={`flex-1 py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 ${
                    tab === 'setoran' ? 'bg-emerald-50 text-emerald-800 border-b-2 border-emerald-600' : 'text-slate-600'
                  }`}
                >
                  <History className="w-4 h-4" />
                  Riwayat Setoran ({hasil.riwayat_setoran.length})
                </button>
                <button
                  onClick={() => setTab('penarikan')}
                  className={`flex-1 py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 ${
                    tab === 'penarikan' ? 'bg-emerald-50 text-emerald-800 border-b-2 border-emerald-600' : 'text-slate-600'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  Riwayat Penarikan ({hasil.riwayat_penarikan.length})
                </button>
              </div>

              <div className="p-4">
                {tab === 'setoran' ? (
                  hasil.riwayat_setoran.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-6">Belum ada riwayat setoran sampah.</p>
                  ) : (
                    <div className="space-y-3">
                      {hasil.riwayat_setoran.map((s) => (
                        <div key={s.id} className="border border-slate-200 rounded-xl p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div>
                              <span className="text-xs font-bold text-emerald-700">{s.no_nota}</span>
                              <span className="text-xs text-slate-500 ml-2">{formatTanggal(s.tanggal)}</span>
                            </div>
                            <span className="text-sm font-extrabold text-emerald-700">
                              + {formatRupiah(s.total_nominal_warga)}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {s.items.map((it) => (
                              <span key={it.id} className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                                {it.kode_snapshot}: {it.berat_qty} {it.satuan_snapshot} ({formatRupiah(it.subtotal_warga)})
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : hasil.riwayat_penarikan.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-6">Belum ada riwayat penarikan tabungan.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {hasil.riwayat_penarikan.map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{p.no_penarikan}</p>
                          <p className="text-xs text-slate-500">
                            {formatTanggal(p.tanggal)} • Metode: {p.metode}
                          </p>
                        </div>
                        <span className="text-sm font-extrabold text-rose-600">- {formatRupiah(p.nominal_tarik)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Daftar Harga Sampah */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <Tags className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">Daftar Harga Sampah Terpilah ({hargaSampah.length} Item)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama Item</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Satuan</th>
                  <th className="px-4 py-3 text-right">Harga Warga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hargaSampah.map((h) => (
                  <tr key={h.id} className="hover:bg-emerald-50/40">
                    <td className="px-4 py-2.5 font-bold text-emerald-800">{h.kode}</td>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-900">{h.nama_item}</p>
                      {h.panduan_pilah && <p className="text-xs text-slate-500">{h.panduan_pilah}</p>}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{h.kategori_utama}</td>
                    <td className="px-4 py-2.5 text-slate-600">{h.satuan}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-emerald-700">
                      {h.kode === 'B3-ELEKTRONIK' ? 'Donasi (Rp 0)' : formatRupiah(h.harga_warga)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
