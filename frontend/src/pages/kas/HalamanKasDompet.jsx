import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Wallet, Plus, ArrowLeftRight, Building2, Banknote, Smartphone, Pencil, Trash2 } from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage, todayYmd } from '../../lib/klienApi';

export default function HalamanKasDompet() {
  const [akun, setAkun] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showAdd, setShowAdd] = useState(false);
  const [formAdd, setFormAdd] = useState({ nama_akun: '', jenis: 'TUNAI', unit_usaha: 'MART', nomor_rekening: '-', saldo_saat_ini: 0 });

  const [editTarget, setEditTarget] = useState(null);
  const [formEdit, setFormEdit] = useState({ nama_akun: '', jenis: 'TUNAI', unit_usaha: 'MART', nomor_rekening: '-' });
  const [deleteTarget, setDeleteTarget] = useState(null);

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
      setFormAdd({ nama_akun: '', jenis: 'TUNAI', unit_usaha: 'MART', nomor_rekening: '-', saldo_saat_ini: 0 });
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleUpdateAkun = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      await api.put(`/kas/akun/${editTarget.id}`, formEdit);
      toast.success('Dompet/rekening berhasil diperbarui.');
      setEditTarget(null);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeleteAkun = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/kas/akun/${deleteTarget.id}`);
      toast.success('Dompet/rekening berhasil dihapus.');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      setDeleteTarget(null);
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

  const getUnit = (a) => (a.unit_usaha === 'BANK_SAMPAH' || /sampah/i.test(String(a.nama_akun || '')) ? 'BANK_SAMPAH' : 'MART');
  const akunMart = akun.filter((a) => getUnit(a) === 'MART');
  const akunBankSampah = akun.filter((a) => getUnit(a) === 'BANK_SAMPAH');
  const saldoMart = akunMart.reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0);
  const saldoBankSampah = akunBankSampah.reduce((s, a) => s + Number(a.saldo_saat_ini || 0), 0);
  const totalSaldo = saldoMart + saldoBankSampah;
  const asalAkun = akun.find((a) => String(a.id) === String(formTransfer.akun_asal_id));
  const tujuanOptions = asalAkun
    ? akun.filter((a) => getUnit(a) === getUnit(asalAkun) && String(a.id) !== String(asalAkun.id))
    : akun;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C36] tracking-tight">
            Dompet &amp; Rekening Kas
          </h1>
          <p className="text-xs sm:text-sm text-[#436152]">
            Total Likuiditas: <span className="font-extrabold text-[#0F4C36]">{formatRupiah(totalSaldo)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowTransfer(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#D6DFC8] hover:bg-[#EFEAD2] text-[#0F4C36] text-xs font-bold transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4 text-[#0F4C36]" />
            Transfer Antar Dompet
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold shadow-sm transition-colors"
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
        <div className="space-y-8">
          {[
            { key: 'MART', title: 'Dompet Mart (Buruan Hade)', subtitle: 'Menampung belanja Mart, POS & Pesanan warga', list: akunMart, subtotal: saldoMart },
            { key: 'BANK_SAMPAH', title: 'Dompet Bank Sampah', subtitle: 'Menampung transaksi Bank Sampah (penjualan pengepul & penarikan warga)', list: akunBankSampah, subtotal: saldoBankSampah },
          ].map((group) => (
            <section key={group.key} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-[#D6DFC8] pb-2">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                    {group.title}
                  </h2>
                  <p className="text-xs text-[#577364]">{group.subtitle}</p>
                </div>
                <p className="text-xs sm:text-sm font-extrabold text-[#0F4C36]">
                  Subtotal: {formatRupiah(group.subtotal)}
                </p>
              </div>

              {group.list.length === 0 ? (
                <p className="text-xs text-[#577364] py-4">Belum ada dompet untuk unit ini.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {group.list.map((a) => {
                    const Icon = a.jenis === 'BANK' ? Building2 : a.jenis === 'EWALLET' ? Smartphone : Banknote;
                    const palette =
                      a.jenis === 'BANK'
                        ? { body: 'bg-[#0F4C36]', flap: 'bg-[#0A3827]', badge: 'bg-[#A3D929] text-[#0F4C36]' }
                        : a.jenis === 'EWALLET'
                        ? { body: 'bg-[#1D5E45]', flap: 'bg-[#134632]', badge: 'bg-[#F06418] text-white' }
                        : { body: 'bg-[#16553E]', flap: 'bg-[#0E3D2C]', badge: 'bg-[#EBF5D6] text-[#0F4C36]' };

                    return (
                      <div
                        key={a.id}
                        className={`relative rounded-[26px] ${palette.body} text-white shadow-md overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5`}
                      >
                        {/* Stitched inner wallet border */}
                        <div className="pointer-events-none absolute inset-2 rounded-[20px] border border-dashed border-white/25" />

                        {/* Top Wallet Flap */}
                        <div className={`relative ${palette.flap} px-5 pt-4 pb-5 rounded-b-[28px] border-b border-dashed border-white/25`}>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${palette.badge}`}>
                                <Icon className="w-3.5 h-3.5" />
                                {a.jenis}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/15 text-white">
                                {group.key === 'BANK_SAMPAH' ? 'Bank Sampah' : 'Mart'}
                              </span>
                              {a.is_default && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#A3D929]/25 text-[#EBF5D6]">
                                  Utama
                                </span>
                              )}
                            </div>

                            {/* Edit & Delete Actions */}
                            <div className="relative z-10 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditTarget(a);
                                  setFormEdit({
                                    nama_akun: a.nama_akun || '',
                                    jenis: a.jenis || 'TUNAI',
                                    unit_usaha: getUnit(a),
                                    nomor_rekening: a.nomor_rekening || '-',
                                  });
                                }}
                                title="Edit Dompet"
                                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/90 transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {!a.is_default && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(a)}
                                  title="Hapus Dompet"
                                  className="p-1.5 rounded-full bg-white/10 hover:bg-rose-500/80 text-white/90 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Center Magnetic Clasp Strap */}
                          <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 -bottom-3.5 w-11 h-7 rounded-b-xl bg-[#A3D929] border-2 border-[#0F4C36] shadow-sm flex items-center justify-center">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#F06418] ring-2 ring-[#0F4C36]/40" />
                          </div>
                        </div>

                        {/* Wallet Body */}
                        <div className="relative px-5 pt-6 pb-5 space-y-3">
                          <div>
                            <h3 className="font-display font-extrabold text-white text-base leading-snug">
                              {a.nama_akun}
                            </h3>
                            <p className="text-xs text-white/65 mt-0.5">
                              No. Rek: {a.nomor_rekening || '-'}
                            </p>
                          </div>

                          <div className="pt-2.5 border-t border-white/15 flex items-end justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">Saldo Saat Ini</p>
                              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#A3D929] mt-0.5">
                                {formatRupiah(a.saldo_saat_ini)}
                              </p>
                            </div>
                            <Wallet className="w-5 h-5 text-white/30" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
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
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unit Usaha</label>
              <select
                value={formAdd.unit_usaha}
                onChange={(e) => setFormAdd({ ...formAdd, unit_usaha: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
              >
                <option value="MART">Mart (Buruan Hade)</option>
                <option value="BANK_SAMPAH">Bank Sampah</option>
              </select>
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
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#F06418] hover:bg-[#D9530D] text-white text-sm font-extrabold">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Edit Dompet */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleUpdateAkun} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">Edit Dompet / Rekening</h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Dompet / Rekening</label>
              <input
                type="text"
                required
                value={formEdit.nama_akun}
                onChange={(e) => setFormEdit({ ...formEdit, nama_akun: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Unit Usaha</label>
                <select
                  value={formEdit.unit_usaha}
                  onChange={(e) => setFormEdit({ ...formEdit, unit_usaha: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold"
                >
                  <option value="MART">Mart (Buruan Hade)</option>
                  <option value="BANK_SAMPAH">Bank Sampah</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jenis</label>
                <select
                  value={formEdit.jenis}
                  onChange={(e) => setFormEdit({ ...formEdit, jenis: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
                >
                  <option value="TUNAI">TUNAI</option>
                  <option value="BANK">BANK</option>
                  <option value="EWALLET">EWALLET</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nomor Rekening / Akun</label>
              <input
                type="text"
                value={formEdit.nomor_rekening}
                onChange={(e) => setFormEdit({ ...formEdit, nomor_rekening: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditTarget(null)} className="px-4 py-2 rounded-xl border border-[#D6DFC8] text-sm font-bold text-[#436152]">
                Batal
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#F06418] hover:bg-[#D9530D] text-white text-sm font-extrabold">
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Dompet */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-[#D6DFC8]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold text-[#0F4C36]">
                  Hapus Dompet?
                </h2>
                <p className="text-xs text-[#577364]">Tindakan ini tidak dapat dibatalkan.</p>
              </div>
            </div>

            <p className="text-sm text-[#436152]">
              Apakah Anda yakin ingin menghapus dompet{' '}
              <strong className="text-[#0F4C36]">&ldquo;{deleteTarget.nama_akun}&rdquo;</strong>?
            </p>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full border border-[#D6DFC8] text-xs font-bold text-[#436152] hover:bg-[#FAF7E8]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteAkun}
                className="px-5 py-2 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold"
              >
                Ya, Yakin Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Transfer Antar Dompet */}
      {showTransfer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleTransfer} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Transfer Antar Dompet / Rekening</h2>
            <p className="text-xs text-slate-500">Memindahkan dana internal dalam unit usaha yang sama (Mart ↔ Mart, atau Bank Sampah ↔ Bank Sampah).</p>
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
                onChange={(e) => setFormTransfer({ ...formTransfer, akun_asal_id: e.target.value, akun_tujuan_id: '' })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">-- Pilih Asal --</option>
                {akun.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{getUnit(a) === 'BANK_SAMPAH' ? 'Bank Sampah' : 'Mart'}] {a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})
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
                {tujuanOptions.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{getUnit(a) === 'BANK_SAMPAH' ? 'Bank Sampah' : 'Mart'}] {a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})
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
