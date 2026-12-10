import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ShoppingCart, Search, Trash2, Printer, Share2, CheckCircle2, Info } from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage } from '../../lib/klienApi';

export default function HalamanPosKasir() {
  const [produk, setProduk] = useState([]);
  const [kontak, setKontak] = useState([]);
  const [akun, setAkun] = useState([]);
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [search, setSearch] = useState('');

  const [cart, setCart] = useState([]);
  const [kontakId, setKontakId] = useState('');
  const [namaPembeli, setNamaPembeli] = useState('Pembeli Umum');
  const [diskon, setDiskon] = useState(0);
  const [metodeBayar, setMetodeBayar] = useState('TUNAI');
  const [akunKasId, setAkunKasId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [struk, setStruk] = useState(null);

  const loadData = async () => {
    try {
      const [pRes, kRes, aRes] = await Promise.all([
        api.get('/pos/produk', { params: { aktif: 'true' } }),
        api.get('/kontak'),
        api.get('/kas/akun'),
      ]);
      setProduk(pRes.data?.data || []);
      setKontak(kRes.data?.data || []);
      const akunList = aRes.data?.data || [];
      setAkun(akunList);
      const defaultPos = akunList.find((a) => a.nama_akun.toLowerCase().includes('pos')) || akunList[0];
      if (defaultPos && !akunKasId) setAkunKasId(String(defaultPos.id));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addToCart = (item) => {
    if (Number(item.stok) <= 0) {
      toast.error(`Stok ${item.nama_produk} habis.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.produk_id === item.id);
      if (existing) {
        const nextQty = Number((Number(existing.qty) + 1).toFixed(2));
        if (nextQty > Number(item.stok)) {
          toast.error(`Stok maksimal ${item.nama_produk} adalah ${item.stok} ${item.satuan}.`);
          return prev;
        }
        return prev.map((c) => (c.produk_id === item.id ? { ...c, qty: nextQty } : c));
      }
      return [
        ...prev,
        {
          produk_id: item.id,
          nama_produk: item.nama_produk,
          satuan: item.satuan,
          harga_jual: item.harga_jual,
          stok: item.stok,
          qty: Math.min(1, Number(item.stok)),
        },
      ];
    });
  };

  const updateQty = (produkId, newQty) => {
    const q = Number(newQty);
    if (Number.isNaN(q) || q <= 0) return;
    setCart((prev) => prev.map((c) => (c.produk_id === produkId ? { ...c, qty: q } : c)));
  };

  const totalBelanja = cart.reduce((s, c) => s + Math.round(Number(c.qty) * Number(c.harga_jual)), 0);
  const grandTotal = Math.max(0, totalBelanja - Number(diskon || 0));

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Keranjang belanja masih kosong.');
      return;
    }
    if (metodeBayar === 'KASBON_BELUM_BAYAR' && !kontakId) {
      toast.error('Metode KASBON wajib memilih Kontak Pembeli.');
      return;
    }
    if (metodeBayar !== 'KASBON_BELUM_BAYAR' && !akunKasId) {
      toast.error('Pilih dompet/rekening kasir penerima.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/pos/checkout', {
        nama_pembeli: namaPembeli,
        kontak_id: kontakId ? Number(kontakId) : null,
        diskon: Number(diskon || 0),
        metode_bayar: metodeBayar,
        akun_kas_id: metodeBayar !== 'KASBON_BELUM_BAYAR' ? Number(akunKasId) : null,
        items: cart.map((c) => ({ produk_id: c.produk_id, qty: Number(c.qty) })),
      });
      toast.success('Transaksi POS berhasil!');
      setStruk(res.data?.data);
      setCart([]);
      setDiskon(0);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const shareWhatsApp = (s) => {
    const lines = [
      `*STRUK BURUAN HADE - BUMI HADE*`,
      `No: ${s.no_struk}`,
      `Pembeli: ${s.nama_pembeli}`,
      `Metode: ${s.metode_bayar}`,
      `----------------`,
      ...(s.items || []).map(
        (it) => `${it.nama_produk_snapshot} (${it.qty} ${it.satuan_snapshot}) = ${formatRupiah(it.subtotal)}`
      ),
      `----------------`,
      `Total: ${formatRupiah(s.grand_total)}`,
      `Terima kasih telah berbelanja hasil panen warga Bumi Hade!`,
    ];
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
  };

  const filteredProduk = produk.filter((p) => {
    const matchKat = !kategoriFilter || p.kategori === kategoriFilter;
    const matchSearch =
      !search ||
      p.nama_produk.toLowerCase().includes(search.toLowerCase()) ||
      p.kode_produk.toLowerCase().includes(search.toLowerCase());
    return matchKat && matchSearch;
  });

  return (
    <div className="space-y-4">
      <div className="no-print">
        <h1 className="text-2xl font-extrabold text-slate-900">Kasir POS Buruan Hade</h1>
        <p className="text-sm text-slate-500">Penjualan langsung hasil kebun & ternak Bumi Hade.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        {/* Product Catalog */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari sayur, buah, lele..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['', 'Sayuran', 'Buah', 'Perikanan', 'Olahan'].map((k) => (
                <button
                  key={k}
                  onClick={() => setKategoriFilter(k)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    kategoriFilter === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {k || 'Semua'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProduk.map((p) => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                disabled={Number(p.stok) <= 0}
                className="text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-500 hover:shadow-md p-4 transition-all disabled:opacity-50 flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                    {p.kategori}
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm mt-2 line-clamp-2">{p.nama_produk}</h3>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100">
                  <p className="text-base font-extrabold text-emerald-700">
                    {formatRupiah(p.harga_jual)}
                    <span className="text-xs font-normal text-slate-500">/{p.satuan}</span>
                  </p>
                  <p className={`text-[11px] font-semibold mt-0.5 ${Number(p.stok) <= 3 ? 'text-rose-600' : 'text-slate-500'}`}>
                    Stok: {p.stok} {p.satuan}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Cart & Payment */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4 h-fit sticky top-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-emerald-600" />
                Keranjang Kasir ({cart.length})
              </h2>
              {cart.length > 0 && (
                <button onClick={() => setCart([])} className="text-xs font-bold text-rose-600 hover:underline">
                  Kosongkan
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">Tap produk di sebelah kiri untuk menambahkan ke keranjang.</p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {cart.map((c) => (
                  <div key={c.produk_id} className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate">{c.nama_produk}</p>
                      <p className="text-xs text-slate-500">
                        {formatRupiah(c.harga_jual)} / {c.satuan}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max={c.stok}
                        value={c.qty}
                        onChange={(e) => updateQty(c.produk_id, e.target.value)}
                        className="w-16 px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-center bg-white"
                      />
                      <button
                        onClick={() => setCart(cart.filter((x) => x.produk_id !== c.produk_id))}
                        className="p-1.5 text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pembeli (Pilih Kontak / Umum)</label>
                <select
                  value={kontakId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setKontakId(id);
                    const found = kontak.find((k) => String(k.id) === id);
                    setNamaPembeli(found ? found.nama : 'Pembeli Umum');
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="">Pembeli Umum</option>
                  {kontak.map((k) => (
                    <option key={k.id} value={k.id}>{k.nama} ({k.tipe_kontak})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Metode Pembayaran</label>
                  <select
                    value={metodeBayar}
                    onChange={(e) => setMetodeBayar(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                  >
                    <option value="TUNAI">TUNAI</option>
                    <option value="TRANSFER">TRANSFER</option>
                    <option value="QRIS">QRIS</option>
                    <option value="KASBON_BELUM_BAYAR">KASBON (Belum Bayar)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Diskon (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={diskon}
                    onChange={(e) => setDiskon(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {metodeBayar !== 'KASBON_BELUM_BAYAR' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Masuk ke Dompet / Rekening</label>
                  <select
                    value={akunKasId}
                    onChange={(e) => setAkunKasId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    {akun.map((a) => (
                      <option key={a.id} value={a.id}>{a.nama_akun}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 text-emerald-700 mt-0.5" />
                <span>Tabungan Bank Sampah tidak dapat digunakan sebagai metode pembayaran di kasir POS.</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-slate-600">Grand Total</span>
              <span className="text-2xl font-extrabold text-emerald-700">{formatRupiah(grandTotal)}</span>
            </div>
            <button
              onClick={handleCheckout}
              disabled={submitting || cart.length === 0}
              className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-md shadow-emerald-600/20"
            >
              {submitting ? 'Memproses...' : 'Bayar & Cetak Struk'}
            </button>
          </div>
        </div>
      </div>

      {/* Modal Struk Digital */}
      {struk && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="text-center border-b border-dashed border-slate-300 pb-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-1 no-print" />
              <h3 className="font-extrabold text-lg text-slate-900">BURUAN HADE - BUMI HADE</h3>
              <p className="text-xs text-slate-500">{struk.no_struk}</p>
              <p className="text-xs text-slate-500">Pembeli: {struk.nama_pembeli} • {struk.metode_bayar}</p>
            </div>
            <div className="space-y-1.5 text-xs">
              {(struk.items || []).map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>{it.nama_produk_snapshot} ({it.qty} {it.satuan_snapshot})</span>
                  <span className="font-bold">{formatRupiah(it.subtotal)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-dashed border-slate-300 pt-3 space-y-1 text-sm">
              {Number(struk.diskon) > 0 && (
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Diskon</span>
                  <span>-{formatRupiah(struk.diskon)}</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-base text-slate-900">
                <span>TOTAL</span>
                <span>{formatRupiah(struk.grand_total)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 no-print">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold"
              >
                <Printer className="w-4 h-4" />
                Cetak Struk
              </button>
              <button
                onClick={() => shareWhatsApp(struk)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                <Share2 className="w-4 h-4" />
                Kirim WA
              </button>
            </div>
            <button
              onClick={() => setStruk(null)}
              className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold no-print"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
