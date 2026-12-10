import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Home,
  LogOut,
  Minus,
  Plus,
  Recycle,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sprout,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

function formatRupiah(val) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);
}

function formatTanggal(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

const STATUS_BAYAR_BADGE = {
  BELUM_BAYAR: 'bg-amber-100 text-amber-800',
  DP_SEBAGIAN: 'bg-blue-100 text-blue-800',
  SUDAH_BAYAR: 'bg-emerald-100 text-emerald-800',
};

const STATUS_PESANAN_BADGE = {
  DIPESAN: 'bg-[#EBF5D6] text-[#0F4C36]',
  SELESAI_DIAMBIL: 'bg-emerald-100 text-emerald-800',
  DIBATALKAN: 'bg-rose-100 text-rose-700',
};

const KATEGORI_LIST = ['Semua', 'Sayuran', 'Buah', 'Perikanan', 'Olahan'];

export default function HalamanPortalWarga() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('tabungan');
  const [loadingTabungan, setLoadingTabungan] = useState(true);
  const [tabunganData, setTabunganData] = useState(null);
  const [tabunganError, setTabunganError] = useState('');

  const [produkList, setProdukList] = useState([]);
  const [loadingProduk, setLoadingProduk] = useState(true);
  const [searchProduk, setSearchProduk] = useState('');
  const [filterKategori, setFilterKategori] = useState('Semua');
  const [cart, setCart] = useState({});
  const [tanggalAmbil, setTanggalAmbil] = useState('');
  const [catatanOrder, setCatatanOrder] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const [pesananList, setPesananList] = useState([]);
  const [loadingPesanan, setLoadingPesanan] = useState(true);

  const fetchTabungan = useCallback(async () => {
    setLoadingTabungan(true);
    setTabunganError('');
    try {
      const { data } = await api.get('/warga-portal/tabungan');
      setTabunganData(data?.data || null);
    } catch (err) {
      setTabunganError(getApiErrorMessage(err, 'Gagal memuat data tabungan pribadi.'));
    } finally {
      setLoadingTabungan(false);
    }
  }, []);

  const fetchProduk = useCallback(async () => {
    setLoadingProduk(true);
    try {
      const { data } = await api.get('/warga-portal/produk');
      setProdukList(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal memuat produk panen.'));
    } finally {
      setLoadingProduk(false);
    }
  }, []);

  const fetchPesanan = useCallback(async () => {
    setLoadingPesanan(true);
    try {
      const { data } = await api.get('/warga-portal/pesanan');
      setPesananList(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal memuat riwayat pesanan.'));
    } finally {
      setLoadingPesanan(false);
    }
  }, []);

  useEffect(() => {
    fetchTabungan();
    fetchProduk();
    fetchPesanan();
  }, [fetchTabungan, fetchProduk, fetchPesanan]);

  const filteredProduk = useMemo(() => {
    const q = searchProduk.trim().toLowerCase();
    return produkList.filter((p) => {
      if (filterKategori !== 'Semua' && p.kategori !== filterKategori) return false;
      if (!q) return true;
      return (
        String(p.nama_produk || '').toLowerCase().includes(q) ||
        String(p.kode_produk || '').toLowerCase().includes(q)
      );
    });
  }, [produkList, filterKategori, searchProduk]);

  const cartItems = useMemo(() => {
    const map = new Map(produkList.map((p) => [p.id, p]));
    return Object.entries(cart)
      .map(([idStr, qty]) => {
        const produk = map.get(Number(idStr));
        if (!produk || qty <= 0) return null;
        return { produk, qty, subtotal: Math.round(qty * Number(produk.harga_jual || 0)) };
      })
      .filter(Boolean);
  }, [cart, produkList]);

  const totalCart = useMemo(() => cartItems.reduce((sum, it) => sum + it.subtotal, 0), [cartItems]);

  const adjustQty = (produkId, delta) => {
    setCart((prev) => {
      const nextQty = Math.max(0, (prev[produkId] || 0) + delta);
      const copy = { ...prev };
      if (nextQty === 0) {
        delete copy[produkId];
      } else {
        copy[produkId] = nextQty;
      }
      return copy;
    });
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0 || submittingOrder) return;
    setSubmittingOrder(true);
    try {
      const payload = {
        items: cartItems.map((it) => ({ produk_id: it.produk.id, qty: it.qty })),
        tanggal_ambil_kirim: tanggalAmbil || null,
        catatan: catatanOrder.trim(),
      };
      const { data } = await api.post('/warga-portal/pesanan', payload);
      toast.success(data?.message || 'Pesanan berhasil dibuat!');
      setCart({});
      setTanggalAmbil('');
      setCatatanOrder('');
      await fetchPesanan();
      setActiveTab('pesanan');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal mengirim pesanan.'));
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/home', { replace: true });
  };

  const warga = tabunganData?.warga;

  return (
    <div className="min-h-screen bg-[#FAF7E8] text-[#0F4C36]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#FAF7E8]/95 backdrop-blur-md border-b border-[#D6DFC8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/home" className="flex items-center gap-2.5">
            <img src="/bh%201.png" alt="SakuBumi" className="w-10 h-10 object-contain shrink-0" />
            <div className="leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight text-[#0F4C36] block">
                Saku<span className="text-[#F06418]">Bumi</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6F877A]">
                Portal Warga RW 11
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-extrabold text-[#0F4C36]">{user?.nama}</p>
              <p className="text-[11px] text-[#577364]">
                {warga?.kode_warga ? `Kode: ${warga.kode_warga}` : user?.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#D6DFC8] text-xs font-bold text-[#0F4C36] hover:bg-[#EFEAD2] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-24 sm:py-8 sm:pb-8 space-y-6">
        {/* Welcome & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F4C36]">
              Halo, {user?.nama}!
            </h1>
            <p className="text-xs sm:text-sm text-[#436152]">
              Pantau tabungan Bank Sampah pribadi Anda atau pesan hasil panen Buruan SAE.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-2xl bg-white border border-[#D6DFC8] self-start sm:self-auto">
            {[
              { id: 'tabungan', label: 'Tabungan Saya', icon: Wallet },
              { id: 'belanja', label: 'Belanja Panen', icon: ShoppingBag },
              { id: 'pesanan', label: `Pesanan (${pesananList.length})`, icon: ClipboardList },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    active
                      ? 'bg-[#0F4C36] text-white shadow-xs'
                      : 'text-[#436152] hover:text-[#0F4C36]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: TABUNGAN PRIBADI (READ-ONLY) */}
        {activeTab === 'tabungan' && (
          <div className="space-y-6">
            {loadingTabungan ? (
              <div className="rounded-2xl bg-white border border-[#D6DFC8] p-8 text-center text-sm text-[#436152]">
                Memuat data tabungan pribadi...
              </div>
            ) : tabunganError ? (
              <div className="rounded-2xl bg-white border border-rose-200 p-6 text-sm text-rose-700">
                {tabunganError}
              </div>
            ) : (
              <>
                <div className="rounded-3xl bg-[#0F4C36] text-white p-6 sm:p-8 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#A3D929] text-xs font-bold mb-2">
                        <Recycle className="w-3.5 h-3.5" />
                        <span>Tabungan Pribadi • {warga?.kode_warga}</span>
                      </span>
                      <p className="text-xs text-white/75">Saldo Bank Sampah Saat Ini</p>
                      <p className="font-display text-3xl sm:text-4xl font-extrabold mt-1">
                        {formatRupiah(warga?.saldo_bank_sampah)}
                      </p>
                      {warga?.alamat_blok && (
                        <p className="text-xs text-white/70 mt-1">{warga.alamat_blok}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div className="rounded-2xl bg-white/10 px-4 py-3">
                        <p className="text-[11px] text-white/70">Total Sampah</p>
                        <p className="font-display text-lg font-extrabold text-[#A3D929]">
                          {warga?.total_berat_disetor || 0} kg
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/10 px-4 py-3">
                        <p className="text-[11px] text-white/70">Jumlah Setoran</p>
                        <p className="font-display text-lg font-extrabold text-white">
                          {warga?.jumlah_setoran || 0}x
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Riwayat Setoran */}
                  <div className="rounded-2xl bg-white border border-[#D6DFC8] p-5 space-y-4">
                    <h2 className="font-display text-base font-extrabold text-[#0F4C36]">
                      Riwayat Setoran Sampah
                    </h2>
                    {tabunganData?.riwayat_setoran?.length ? (
                      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                        {tabunganData.riwayat_setoran.map((s) => (
                          <div
                            key={s.id}
                            className="p-3.5 rounded-xl bg-[#FAF7E8] border border-[#E2E6D8] space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#0F4C36]">
                                {s.no_nota} • {formatTanggal(s.tanggal)}
                              </span>
                              <span className="text-xs font-extrabold text-emerald-700">
                                +{formatRupiah(s.total_nominal_warga)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#577364]">
                              Total berat: <strong>{s.total_berat} kg</strong>
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#577364]">Belum ada riwayat setoran sampah.</p>
                    )}
                  </div>

                  {/* Riwayat Penarikan */}
                  <div className="rounded-2xl bg-white border border-[#D6DFC8] p-5 space-y-4">
                    <h2 className="font-display text-base font-extrabold text-[#0F4C36]">
                      Riwayat Penarikan Saldo
                    </h2>
                    {tabunganData?.riwayat_penarikan?.length ? (
                      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                        {tabunganData.riwayat_penarikan.map((p) => (
                          <div
                            key={p.id}
                            className="p-3.5 rounded-xl bg-[#FAF7E8] border border-[#E2E6D8] flex items-center justify-between gap-2"
                          >
                            <div>
                              <p className="text-xs font-extrabold text-[#0F4C36]">
                                {p.no_penarikan} • {formatTanggal(p.tanggal)}
                              </p>
                              <p className="text-[11px] text-[#577364]">
                                Metode: {p.metode} {p.keterangan ? `• ${p.keterangan}` : ''}
                              </p>
                            </div>
                            <span className="text-xs font-extrabold text-[#F06418]">
                              -{formatRupiah(p.nominal)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#577364]">Belum ada riwayat penarikan saldo.</p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: BELANJA & PESAN HASIL PANEN */}
        {activeTab === 'belanja' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#577364] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchProduk}
                    onChange={(e) => setSearchProduk(e.target.value)}
                    placeholder="Cari sayuran, buah, ikan, atau olahan..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#D6DFC8] text-sm text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {KATEGORI_LIST.map((kat) => (
                    <button
                      key={kat}
                      type="button"
                      onClick={() => setFilterKategori(kat)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors ${
                        filterKategori === kat
                          ? 'bg-[#0F4C36] text-white border-[#0F4C36]'
                          : 'bg-white text-[#436152] border-[#D6DFC8] hover:bg-[#EFEAD2]'
                      }`}
                    >
                      {kat}
                    </button>
                  ))}
                </div>
              </div>

              {loadingProduk ? (
                <div className="rounded-2xl bg-white border border-[#D6DFC8] p-8 text-center text-sm text-[#436152]">
                  Memuat katalog hasil panen...
                </div>
              ) : filteredProduk.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#D6DFC8] p-8 text-center text-sm text-[#577364]">
                  Belum ada produk yang cocok.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredProduk.map((p) => {
                    const qtyInCart = cart[p.id] || 0;
                    return (
                      <div
                        key={p.id}
                        className="rounded-2xl bg-white border border-[#D6DFC8] p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EBF5D6] text-[#0F4C36] text-[11px] font-bold">
                              <Sprout className="w-3 h-3" />
                              {p.kategori}
                            </span>
                            <span className="text-[11px] text-[#577364]">Stok: {p.stok} {p.satuan}</span>
                          </div>
                          <h3 className="font-display text-base font-extrabold text-[#0F4C36]">
                            {p.nama_produk}
                          </h3>
                          <p className="text-sm font-extrabold text-[#F06418] mt-1">
                            {formatRupiah(p.harga_jual)}{' '}
                            <span className="text-xs font-medium text-[#577364]">/ {p.satuan}</span>
                          </p>
                        </div>

                        {qtyInCart === 0 ? (
                          <button
                            type="button"
                            onClick={() => adjustQty(p.id, 1)}
                            className="w-full py-2.5 rounded-xl bg-[#A3D929] hover:bg-[#93C91E] text-[#0F4C36] text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Tambah ke Keranjang</span>
                          </button>
                        ) : (
                          <div className="flex items-center justify-between bg-[#FAF7E8] border border-[#D6DFC8] rounded-xl p-1.5">
                            <button
                              type="button"
                              onClick={() => adjustQty(p.id, -1)}
                              className="w-8 h-8 rounded-lg bg-white border border-[#D6DFC8] flex items-center justify-center text-[#0F4C36] hover:bg-[#EFEAD2]"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="text-sm font-extrabold text-[#0F4C36]">
                              {qtyInCart} {p.satuan}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustQty(p.id, 1)}
                              className="w-8 h-8 rounded-lg bg-[#0F4C36] text-white flex items-center justify-center hover:bg-[#146346]"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Keranjang & Form Pesanan */}
            <form
              onSubmit={handleSubmitOrder}
              className="lg:col-span-4 rounded-2xl bg-white border border-[#D6DFC8] p-5 space-y-4 sticky top-20"
            >
              <div className="flex items-center gap-2 border-b border-[#EEF1E6] pb-3">
                <ShoppingCart className="w-5 h-5 text-[#F06418]" />
                <h2 className="font-display text-base font-extrabold text-[#0F4C36]">
                  Keranjang Pesanan
                </h2>
              </div>

              {cartItems.length === 0 ? (
                <p className="text-xs text-[#577364] py-4 text-center">
                  Belum ada produk dipilih. Klik &ldquo;Tambah ke Keranjang&rdquo; pada produk panen.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {cartItems.map(({ produk, qty, subtotal }) => (
                    <div
                      key={produk.id}
                      className="flex items-center justify-between gap-2 text-xs border-b border-[#F3F5EC] pb-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#0F4C36] truncate">{produk.nama_produk}</p>
                        <p className="text-[#577364]">
                          {qty} {produk.satuan} × {formatRupiah(produk.harga_jual)}
                        </p>
                      </div>
                      <span className="font-extrabold text-[#0F4C36] shrink-0">
                        {formatRupiah(subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 pt-2 border-t border-[#EEF1E6]">
                <div>
                  <label className="block text-xs font-bold text-[#0F4C36] mb-1">
                    Rencana Ambil / Kirim (Opsional)
                  </label>
                  <input
                    type="date"
                    value={tanggalAmbil}
                    onChange={(e) => setTanggalAmbil(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F4C36] mb-1">
                    Catatan Pesanan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={catatanOrder}
                    onChange={(e) => setCatatanOrder(e.target.value)}
                    placeholder="Contoh: Diantar ke Blok A2 atau ambil sore"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs font-bold text-[#436152]">Estimasi Total</span>
                  <span className="font-display text-lg font-extrabold text-[#0F4C36]">
                    {formatRupiah(totalCart)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={cartItems.length === 0 || submittingOrder}
                  className="w-full py-3 rounded-xl bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white text-sm font-extrabold transition-colors"
                >
                  {submittingOrder ? 'Mengirim Pesanan...' : 'Kirim Pesanan'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: PESANAN SAYA */}
        {activeTab === 'pesanan' && (
          <div className="space-y-4">
            {loadingPesanan ? (
              <div className="rounded-2xl bg-white border border-[#D6DFC8] p-8 text-center text-sm text-[#436152]">
                Memuat daftar pesanan Anda...
              </div>
            ) : pesananList.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#D6DFC8] p-8 text-center space-y-3">
                <p className="text-sm text-[#577364]">Anda belum memiliki pesanan hasil panen.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('belanja')}
                  className="px-4 py-2 rounded-xl bg-[#A3D929] text-[#0F4C36] text-xs font-extrabold"
                >
                  Belanja Sekarang
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pesananList.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-white border border-[#D6DFC8] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#0F4C36]">{order.no_pesanan}</p>
                        <p className="text-[11px] text-[#577364]">
                          Dipesan: {formatTanggal(order.tanggal_pesan)}
                          {order.tanggal_ambil_kirim
                            ? ` • Ambil/Kirim: ${formatTanggal(order.tanggal_ambil_kirim)}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 justify-end">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            STATUS_PESANAN_BADGE[order.status_pesanan] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {order.status_pesanan}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            STATUS_BAYAR_BADGE[order.status_bayar] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {order.status_bayar}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 border-t border-[#F1F3EA] pt-2.5">
                      {(order.items || []).map((it) => (
                        <div key={it.id} className="flex justify-between text-xs text-[#436152]">
                          <span>
                            {it.nama_item} ({it.qty} {it.satuan})
                          </span>
                          <span className="font-bold text-[#0F4C36]">{formatRupiah(it.subtotal)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#F1F3EA] pt-2.5">
                      <span className="text-xs font-bold text-[#577364]">Total Pesanan</span>
                      <span className="font-display text-base font-extrabold text-[#F06418]">
                        {formatRupiah(order.total_nominal)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Center-Action Bottom Navigation (Warga) */}
      <nav
        aria-label="Navigasi cepat warga"
        className="fixed bottom-3 inset-x-3 z-50 sm:hidden"
      >
        <div className="relative bg-white/95 backdrop-blur-md border border-[#D6DFC8] rounded-[24px] shadow-[0_12px_32px_-6px_rgba(15,76,54,0.22)] h-16 px-1 grid grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => {
              setActiveTab('tabungan');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${
              activeTab === 'tabungan' ? 'text-[#F06418]' : 'text-[#436152]'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span>Tabungan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('belanja');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${
              activeTab === 'belanja' ? 'text-[#F06418]' : 'text-[#436152]'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span>Belanja</span>
          </button>

          <div className="flex flex-col items-center justify-center -mt-7">
            <button
              type="button"
              onClick={() => {
                setActiveTab('belanja');
                window.scrollTo({ top: cartItems.length > 0 ? document.body.scrollHeight : 0, behavior: 'smooth' });
              }}
              aria-label="Pesan Hasil Panen"
              className="relative w-14 h-14 rounded-full bg-[#F06418] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(240,100,24,0.45)] ring-4 ring-[#FAF7E8] active:scale-95 transition-transform"
            >
              <Plus className="w-6 h-6" strokeWidth={2.75} />
              {cartItems.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#0F4C36] text-[#A3D929] text-[10px] font-extrabold flex items-center justify-center border-2 border-[#FAF7E8]">
                  {cartItems.length}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab('pesanan');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${
              activeTab === 'pesanan' ? 'text-[#F06418]' : 'text-[#436152]'
            }`}
          >
            <ClipboardList className="w-5 h-5" />
            <span>Pesanan</span>
          </button>

          <Link
            to="/home"
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold text-[#436152] hover:text-[#F06418] transition-colors"
          >
            <Home className="w-5 h-5" />
            <span>Beranda</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
