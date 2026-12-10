import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2, CheckCircle2, Clock, XCircle, Banknote } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';

export default function HalamanKasPesanan() {
  const [pesanan, setPesanan] = useState([]);
  const [akun, setAkun] = useState([]);
  const [kontak, setKontak] = useState([]);
  const [produk, setProduk] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('ALL'); // ALL | BELUM_LUNAS | SUDAH_BAYAR

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    tanggal_pesan: todayYmd(),
    tanggal_ambil_kirim: todayYmd(),
    kontak_id: '',
    nama_pemesan: '',
    no_hp_pemesan: '',
    status_bayar: 'BELUM_BAYAR',
    nominal_dibayar: '',
    akun_kas_id: '',
    catatan: '',
    items: [{ produk_id: '', nama_item: '', qty: 1, satuan: 'ikat', harga_satuan: 0 }],
  });

  const [lunasiTarget, setLunasiTarget] = useState(null);
  const [lunasiForm, setLunasiForm] = useState({ akun_kas_id: '', nominal_bayar: '', tanggal: todayYmd() });

  const loadAll = async () => {
    setLoading(true);
    try {
      const params = tab === 'ALL' ? {} : { status_bayar: tab };
      const [pRes, akRes, kRes, prRes] = await Promise.all([
        api.get('/kas/pesanan', { params }),
        api.get('/kas/akun'),
        api.get('/kontak'),
        api.get('/pos/produk'),
      ]);
      setPesanan(pRes.data?.data || []);
      setAkun(akRes.data?.data || []);
      setKontak(kRes.data?.data || []);
      setProduk(prRes.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [tab]);

  const totalForm = form.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.harga_satuan || 0), 0);

  const handleSelectProduk = (idx, produkId) => {
    const next = [...form.items];
    const found = produk.find((p) => String(p.id) === String(produkId));
    if (found) {
      next[idx] = {
        ...next[idx],
        produk_id: found.id,
        nama_item: found.nama_produk,
        satuan: found.satuan,
        harga_satuan: found.harga_jual,
      };
    } else {
      next[idx] = { ...next[idx], produk_id: '' };
    }
    setForm({ ...form, items: next });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/kas/pesanan', {
        ...form,
        kontak_id: form.kontak_id ? Number(form.kontak_id) : null,
        akun_kas_id: form.akun_kas_id ? Number(form.akun_kas_id) : null,
        nominal_dibayar: form.status_bayar === 'DP_SEBAGIAN' ? Number(form.nominal_dibayar || 0) : 0,
      });
      toast.success('Pesanan berhasil dicatat!');
      setShowCreate(false);
      setForm({
        tanggal_pesan: todayYmd(),
        tanggal_ambil_kirim: todayYmd(),
        kontak_id: '',
        nama_pemesan: '',
        no_hp_pemesan: '',
        status_bayar: 'BELUM_BAYAR',
        nominal_dibayar: '',
        akun_kas_id: '',
        catatan: '',
        items: [{ produk_id: '', nama_item: '', qty: 1, satuan: 'ikat', harga_satuan: 0 }],
      });
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleLunasi = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/kas/pesanan/${lunasiTarget.id}/lunasi`, {
        akun_kas_id: Number(lunasiForm.akun_kas_id),
        nominal_bayar: Number(lunasiForm.nominal_bayar),
        tanggal: lunasiForm.tanggal,
      });
      toast.success('Pelunasan pesanan berhasil dicatat ke Kas!');
      setLunasiTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleStatusChange = async (id, status_pesanan) => {
    try {
      await api.patch(`/kas/pesanan/${id}/status`, { status_pesanan });
      toast.success('Status pesanan diperbarui.');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Pencatatan Pesanan (Pre-Order)</h1>
          <p className="text-sm text-slate-500">Catat pesanan panen/barang, pantau status bayar, dan lunasi otomatis ke kas & piutang.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Buat Pesanan Baru
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'ALL', label: 'Semua Pesanan' },
          { key: 'BELUM_LUNAS', label: 'Pesanan Belum Lunas' },
          { key: 'SUDAH_BAYAR', label: 'Sudah Lunas' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              tab === t.key ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Memuat pesanan...</div>
        ) : pesanan.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Tidak ada data pesanan.</div>
        ) : (
          pesanan.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-emerald-800 text-sm">{p.no_pesanan}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        p.status_bayar === 'SUDAH_BAYAR'
                          ? 'bg-emerald-100 text-emerald-800'
                          : p.status_bayar === 'DP_SEBAGIAN'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {p.status_bayar}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                      {p.status_pesanan}
                    </span>
                  </div>
                  <p className="text-base font-bold text-slate-900 mt-1">
                    {p.nama_pemesan} {p.no_hp_pemesan ? `(${p.no_hp_pemesan})` : ''}
                  </p>
                  <p className="text-xs text-slate-500">
                    Pesan: {formatTanggal(p.tanggal_pesan)} • Ambil/Kirim: {formatTanggal(p.tanggal_ambil_kirim)}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">Total Pesanan</p>
                  <p className="text-lg font-extrabold text-slate-900">{formatRupiah(p.total_nominal)}</p>
                  {Number(p.sisa_tagihan) > 0 && (
                    <p className="text-xs font-bold text-rose-600">Sisa Tagihan: {formatRupiah(p.sisa_tagihan)}</p>
                  )}
                </div>
              </div>

              {/* Items */}
              <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1">
                {(p.items || []).map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span className="font-semibold text-slate-700">
                      {it.nama_item} ({it.qty} {it.satuan} × {formatRupiah(it.harga_satuan)})
                    </span>
                    <span className="font-bold text-slate-900">{formatRupiah(it.subtotal)}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-2">
                  {p.status_pesanan === 'DIPESAN' && (
                    <>
                      <button
                        onClick={() => handleStatusChange(p.id, 'SELESAI_DIAMBIL')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Tandai Selesai Diambil
                      </button>
                      <button
                        onClick={() => handleStatusChange(p.id, 'DIBATALKAN')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-bold"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Batalkan
                      </button>
                    </>
                  )}
                </div>

                {p.status_bayar !== 'SUDAH_BAYAR' && p.status_pesanan !== 'DIBATALKAN' && (
                  <button
                    onClick={() => {
                      setLunasiTarget(p);
                      setLunasiForm({
                        akun_kas_id: akun[0]?.id || '',
                        nominal_bayar: p.sisa_tagihan,
                        tanggal: todayYmd(),
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                  >
                    <Banknote className="w-4 h-4" />
                    Lunasi Pembayaran
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Buat Pesanan */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8">
            <h2 className="text-lg font-extrabold text-slate-900">Catat Pesanan Baru</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Pesan</label>
                <input
                  type="date"
                  required
                  value={form.tanggal_pesan}
                  onChange={(e) => setForm({ ...form, tanggal_pesan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Ambil / Kirim</label>
                <input
                  type="date"
                  value={form.tanggal_ambil_kirim}
                  onChange={(e) => setForm({ ...form, tanggal_ambil_kirim: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Kontak (Opsional)</label>
                <select
                  value={form.kontak_id}
                  onChange={(e) => {
                    const k = kontak.find((c) => String(c.id) === e.target.value);
                    setForm({
                      ...form,
                      kontak_id: e.target.value,
                      nama_pemesan: k ? k.nama : form.nama_pemesan,
                      no_hp_pemesan: k ? k.no_hp || '' : form.no_hp_pemesan,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="">-- Input Manual --</option>
                  {kontak.map((k) => (
                    <option key={k.id} value={k.id}>{k.nama} ({k.tipe_kontak})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Pemesan</label>
                <input
                  type="text"
                  required
                  value={form.nama_pemesan}
                  onChange={(e) => setForm({ ...form, nama_pemesan: e.target.value })}
                  placeholder="Nama pemesan"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">No. HP</label>
                <input
                  type="text"
                  value={form.no_hp_pemesan}
                  onChange={(e) => setForm({ ...form, no_hp_pemesan: e.target.value })}
                  placeholder="08..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            {/* Items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase">Daftar Item Pesanan</label>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      items: [...form.items, { produk_id: '', nama_item: '', qty: 1, satuan: 'ikat', harga_satuan: 0 }],
                    })
                  }
                  className="text-xs font-bold text-emerald-700 hover:underline"
                >
                  + Tambah Item
                </button>
              </div>
              {form.items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl">
                  <select
                    value={it.produk_id}
                    onChange={(e) => handleSelectProduk(idx, e.target.value)}
                    className="col-span-12 sm:col-span-3 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  >
                    <option value="">Ketik Manual</option>
                    {produk.map((p) => (
                      <option key={p.id} value={p.id}>{p.nama_produk}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={it.nama_item}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].nama_item = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    placeholder="Nama barang"
                    className="col-span-5 sm:col-span-3 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={it.qty}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].qty = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    placeholder="Qty"
                    className="col-span-2 sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={it.satuan}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].satuan = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    placeholder="Satuan"
                    className="col-span-2 sm:col-span-1 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    value={it.harga_satuan}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].harga_satuan = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    placeholder="Harga"
                    className="col-span-2 sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    disabled={form.items.length === 1}
                    onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}
                    className="col-span-1 text-rose-500 hover:text-rose-700 disabled:opacity-30 flex justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <div className="text-right text-sm font-extrabold text-emerald-800">
                Total Pesanan: {formatRupiah(totalForm)}
              </div>
            </div>

            {/* Pembayaran */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status Pembayaran</label>
                <select
                  value={form.status_bayar}
                  onChange={(e) => setForm({ ...form, status_bayar: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                >
                  <option value="BELUM_BAYAR">BELUM BAYAR (Masuk Piutang)</option>
                  <option value="DP_SEBAGIAN">DP SEBAGIAN</option>
                  <option value="SUDAH_BAYAR">SUDAH BAYAR LUNAS</option>
                </select>
              </div>
              {form.status_bayar === 'DP_SEBAGIAN' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nominal DP (Rp)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.nominal_dibayar}
                    onChange={(e) => setForm({ ...form, nominal_dibayar: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}
              {form.status_bayar !== 'BELUM_BAYAR' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Dompet / Rekening Penerima</label>
                  <select
                    required
                    value={form.akun_kas_id}
                    onChange={(e) => setForm({ ...form, akun_kas_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="">-- Pilih Dompet --</option>
                    {akun.map((a) => (
                      <option key={a.id} value={a.id}>{a.nama_akun}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Simpan Pesanan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Lunasi */}
      {lunasiTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleLunasi} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Lunasi Pembayaran Pesanan</h2>
            <p className="text-xs text-slate-600">
              Pesanan <span className="font-bold">{lunasiTarget.no_pesanan}</span> ({lunasiTarget.nama_pemesan}) • Sisa Tagihan:{' '}
              <span className="font-bold text-rose-600">{formatRupiah(lunasiTarget.sisa_tagihan)}</span>
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Bayar</label>
              <input
                type="date"
                required
                value={lunasiForm.tanggal}
                onChange={(e) => setLunasiForm({ ...lunasiForm, tanggal: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dompet / Rekening Tujuan</label>
              <select
                required
                value={lunasiForm.akun_kas_id}
                onChange={(e) => setLunasiForm({ ...lunasiForm, akun_kas_id: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">-- Pilih Dompet --</option>
                {akun.map((a) => (
                  <option key={a.id} value={a.id}>{a.nama_akun}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nominal Bayar (Rp)</label>
              <input
                type="number"
                required
                min="1"
                max={lunasiTarget.sisa_tagihan}
                value={lunasiForm.nominal_bayar}
                onChange={(e) => setLunasiForm({ ...lunasiForm, nominal_bayar: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setLunasiTarget(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Simpan Pelunasan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
