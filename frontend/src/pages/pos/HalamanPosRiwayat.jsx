import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Receipt } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage } from '../../lib/klienApi';

export default function HalamanPosRiwayat() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/pos/penjualan')
      .then((res) => setSales(res.data?.data || []))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Riwayat Penjualan POS</h1>
        <p className="text-sm text-slate-500">Daftar seluruh transaksi penjualan hasil panen Buruan Hade.</p>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Memuat riwayat...</div>
        ) : sales.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada penjualan POS.</div>
        ) : (
          sales.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-600" />
                  <span className="font-extrabold text-sm text-emerald-800">{s.no_struk}</span>
                  <span className="text-xs text-slate-500">{formatTanggal(s.tanggal)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      s.metode_bayar === 'KASBON_BELUM_BAYAR'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {s.metode_bayar}
                  </span>
                  <span className="font-extrabold text-base text-slate-900">{formatRupiah(s.grand_total)}</span>
                </div>
              </div>
              <p className="text-xs font-semibold text-slate-700">
                Pembeli: {s.nama_pembeli} {s.nama_akun ? `• Masuk ke: ${s.nama_akun}` : ''}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(s.items || []).map((it) => (
                  <span key={it.id} className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                    {it.nama_produk_snapshot}: {it.qty} {it.satuan_snapshot} ({formatRupiah(it.subtotal)})
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
