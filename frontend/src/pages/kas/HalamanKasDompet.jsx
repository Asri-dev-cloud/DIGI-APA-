import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Wallet, Plus, ArrowLeftRight, Building2, Banknote, Smartphone } from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage, todayYmd } from '../../lib/klienApi';

export default function HalamanKasDompet() {
  const [akun, setAkun] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showAdd, setShowAdd] = useState(false);
  const [formAdd, setFormAdd] = useState({ nama_akun: '', jenis: 'TUNAI', nomor_rekening: '-', saldo_saat_ini: 0 });

  const [showTransfer, setShowTransfer] = useState(false);
  const [formTransfer, setFormTransfer] = useState({
    tanggal: todayYmd(),
    akun_asal_id: '',
    akun_tujuan_id: '',
    nominal: '',
    keterangan: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/kas/akun');
      setAkun(res.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateAkun = async (e) => {
    e.preventDefault();
    try {
      await api.post('/kas/akun', {
        ...formAdd,
        saldo_saat_ini: Number(formAdd.saldo_saat_ini || 0),
      });
      toast.success('Dompet/rekening berhasil ditambahkan.');
      setShowAdd(false);
      setFormAdd({ nama_akun: '', jenis: 'TUNAI', nomor_rekening: '-', saldo_saat_ini: 0 });
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    try {
      await api.post('/kas/akun/transfer', {
        ...formTransfer,
        nominal: Number(formTransfer.nominal),
      });
      toast.success('Transfer antar dompet berhasil dicatat.');
      setShowTransfer(false);
      setFormTransfer({ tanggal: todayYmd(), akun_asal_id: '', akun_tujuan_id: '', nominal: '', keterangan: '' });
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const totalSaldo = akun.reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Dompet & Rekening Kas</h1>
          <p className="text-sm text-slate-500">Total Likuiditas: <span className="font-bold text-emerald-700">{formatRupiah(totalSaldo)}</span></p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowTransfer(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold"
          >
            <ArrowLeftRight className="w-4 h-4 text-emerald-600" />
            Transfer Antar Dompet
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Tambah Dompet/Rekening
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-36 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {akun.map((a) => {
            const Icon = a.jenis === 'BANK' ? Building2 : a.jenis === 'EWALLET' ? Smartphone : Banknote;
            return (
              <div key={a.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold">
                      <Icon className="w-3.5 h-3.5" />
                      {a.jenis}
                    </span>
                    <Wallet className="w-4 h-4 text-slate-400" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">{a.nama_akun}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">No. Rek: {a.nomor_rekening || '-'}</p>
                </div>
                <p className="text-xl font-extrabold text-emerald-700 mt-4">{formatRupiah(a.saldo_saat_ini)}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah Dompet */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateAkun} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Tambah Dompet / Rekening</h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Dompet / Rekening</label>
              <input
                type="text"
                required
                value={formAdd.nama_akun}
                onChange={(e) => setFormAdd({ ...formAdd, nama_akun: e.target.value })}
                placeholder="Contoh: Kas Kecil Kebun"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jenis</label>
                <select
                  value={formAdd.jenis}
                  onChange={(e) => setFormAdd({ ...formAdd, jenis: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="TUNAI">TUNAI</option>
                  <option value="BANK">BANK</option>
                  <option value="EWALLET">EWALLET</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Saldo Awal (Rp)</label>
                <input
                  type="number"
                  min="0"
                  value={formAdd.saldo_saat_ini}
                  onChange={(e) => setFormAdd({ ...formAdd, saldo_saat_ini: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nomor Rekening / Akun (Opsional)</label>
              <input
                type="text"
                value={formAdd.nomor_rekening}
                onChange={(e) => setFormAdd({ ...formAdd, nomor_rekening: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Transfer Antar Dompet */}
      {showTransfer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleTransfer} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Transfer Antar Dompet / Rekening</h2>
            <p className="text-xs text-slate-500">Memindahkan dana internal tanpa mengubah total kas keseluruhan.</p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                required
                value={formTransfer.tanggal}
                onChange={(e) => setFormTransfer({ ...formTransfer, tanggal: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dari Dompet / Rekening</label>
              <select
                required
                value={formTransfer.akun_asal_id}
                onChange={(e) => setFormTransfer({ ...formTransfer, akun_asal_id: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">-- Pilih Asal --</option>
                {akun.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Ke Dompet / Rekening Tujuan</label>
              <select
                required
                value={formTransfer.akun_tujuan_id}
                onChange={(e) => setFormTransfer({ ...formTransfer, akun_tujuan_id: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">-- Pilih Tujuan --</option>
                {akun.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nominal Transfer (Rp)</label>
              <input
                type="number"
                required
                min="1"
                value={formTransfer.nominal}
                onChange={(e) => setFormTransfer({ ...formTransfer, nominal: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Keterangan</label>
              <input
                type="text"
                value={formTransfer.keterangan}
                onChange={(e) => setFormTransfer({ ...formTransfer, keterangan: e.target.value })}
                placeholder="Contoh: Setor tunai kasir POS ke Bank BJB"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowTransfer(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Proses Transfer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
