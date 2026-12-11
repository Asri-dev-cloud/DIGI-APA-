import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Apple,
  ChevronRight,
  ClipboardList,
  Clock,
  Cookie,
  Fish,
  Home,
  Leaf,
  LogOut,
  Minus,
  Package,
  Plus,
  Recycle,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, formatTanggal, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';
import FilterDropdown from '../components/FilterDropdown';

function formatRupiah(val) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);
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

const KATEGORI_STYLE = {
  Sayuran: {
    bg: 'from-emerald-50 to-lime-100/80',
    iconBg: 'bg-emerald-600 text-white',
    badge: 'bg-emerald-100 text-emerald-800',
    Icon: Leaf,
  },
  Buah: {
    bg: 'from-orange-50 to-amber-100/80',
    iconBg: 'bg-orange-500 text-white',
    badge: 'bg-orange-100 text-orange-800',
    Icon: Apple,
  },
  Perikanan: {
    bg: 'from-sky-50 to-cyan-100/80',
    iconBg: 'bg-sky-600 text-white',
    badge: 'bg-sky-100 text-sky-800',
    Icon: Fish,
  },
  Olahan: {
    bg: 'from-amber-50 to-yellow-100/80',
    iconBg: 'bg-amber-600 text-white',
    badge: 'bg-amber-100 text-amber-800',
    Icon: Cookie,
  },
};

export default function HalamanPortalWarga() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('belanja');
  const [loadingTabungan, setLoadingTabungan] = useState(true);
  const [tabunganData, setTabunganData] = useState(null);
  const [tabunganError, setTabunganError] = useState('');

  const [produkList, setProdukList] = useState([]);
  const [loadingProduk, setLoadingProduk] = useState(true);
  const [searchProduk, setSearchProduk] = useState('');
  const [filterKategori, setFilterKategori] = useState('Semua');
  const [cart, setCart] = useState({});
  const [cartOpen, setCartOpen] = useState(false);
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

  const totalQty = useMemo(() => cartItems.reduce((sum, it) => sum + it.qty, 0), [cartItems]);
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

  const removeFromCart = (produkId) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[produkId];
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
      toast.success(data?.message || 'Pesanan berhasil dikirim ke Pencatatan Pesanan!');
      setCart({});
      setTanggalAmbil('');
      setCatatanOrder('');
      setCartOpen(false);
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
    <div className="min-h-screen bg-[#F6F8F3] text-[#0F4C36]">
      {/* Sticky GrabMart / Alfamart-style Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E6D8] shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/home" className="flex items-center gap-2.5 shrink-0">
            <img src="/bh%201.png" alt="SakuBumi" className="w-9 h-9 object-contain shrink-0" />
            <div className="leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight text-[#0F4C36] block">
                Saku<span className="text-[#F06418]">Bumi</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Buruan Hade Mart
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Pills */}
          <div className="hidden md:inline-flex p-1 rounded-full bg-[#F6F8F3] border border-[#E2E6D8]">
            {[
              { id: 'belanja', label: 'Belanja Mart', icon: ShoppingBag },
              { id: 'pesanan', label: `Pesanan (${pesananList.length})`, icon: ClipboardList },
              { id: 'tabungan', label: 'Tabungan Saya', icon: Wallet },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold transition-all ${
                    active
                      ? 'bg-[#0F4C36] text-white shadow-xs'
                      : 'text-[#436152] hover:text-[#0F4C36]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Cart Button */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#EBF5D6] hover:bg-[#dff0bd] text-[#0F4C36] text-xs font-extrabold transition-colors"
            >
              <ShoppingCart className="w-4 h-4 text-[#0F4C36]" />
              <span className="hidden sm:inline">Keranjang</span>
              {cartItems.length > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#F06418] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {cartItems.length}
                </span>
              )}
            </button>

            <div className="hidden lg:block text-right pl-1">
              <p className="text-xs font-extrabold text-[#0F4C36] leading-tight">{user?.nama}</p>
              <p className="text-[10px] text-[#577364]">
                {warga?.kode_warga ? `${warga.kode_warga}` : user?.email}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#D6DFC8] text-xs font-bold text-[#0F4C36] hover:bg-[#FAF7E8] transition-colors"
              title="Keluar"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 pb-36 sm:py-7 sm:pb-24 space-y-5">
        {/* TAB 1: BELANJA MART (GRABMART / GOMART / ALFAMART STYLE) */}
        {activeTab === 'belanja' && (
          <div className="space-y-5">
            {/* Promo Hero Banner */}
            <div className="rounded-3xl bg-gradient-to-r from-[#0F4C36] via-[#136A4B] to-[#1D7A56] text-white p-5 sm:p-7 shadow-sm relative overflow-hidden">
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#A3D929] text-[#0F4C36] text-[11px] font-extrabold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Panen Segar RW 11 • Halo, {user?.nama?.split(' ')[0]}!</span>
                  </span>
                  <h1 className="font-display text-xl sm:text-3xl font-extrabold tracking-tight">
                    Belanja Hasil Kebun &amp; UMKM Warga
                  </h1>
                  <p className="text-xs sm:text-sm text-white/85 max-w-xl">
                    Pilih produk segar ke keranjang, klik pesan, dan pesanan Anda langsung tercatat untuk disiapkan pengurus.
                  </p>
                </div>

                {warga && (
                  <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-3 shrink-0">
                    <p className="text-[10px] uppercase tracking-wider text-white/75 font-bold">
                      Saldo Bank Sampah
                    </p>
                    <p className="font-display text-lg font-extrabold text-[#A3D929]">
                      {formatRupiah(warga.saldo_bank_sampah)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Search & Pink FilterDropdown */}
            <div className="bg-white rounded-2xl border border-[#E2E6D8] p-3.5 sm:p-4 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#577364] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchProduk}
                    onChange={(e) => setSearchProduk(e.target.value)}
                    placeholder="Mau belanja apa hari ini? Cari sayur, buah, ikan, olahan..."
                    className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F6F8F3] border border-[#D6DFC8] text-sm text-[#0F4C36] placeholder:text-[#789284] focus:outline-none focus:border-[#0F4C36] focus:bg-white transition-colors"
                  />
                </div>

                <div className="flex items-center gap-2.5">
                  <FilterDropdown
                    label="Filter"
                    activeCount={filterKategori !== 'Semua' ? 1 : 0}
                    align="right"
                    onReset={() => setFilterKategori('Semua')}
                  >
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                        Kategori Produk
                      </p>
                      <div className="flex flex-col gap-1.5">
                        {KATEGORI_LIST.map((kat) => {
                          const style = KATEGORI_STYLE[kat];
                          const Icon = style?.Icon || Package;
                          return (
                            <button
                              key={kat}
                              type="button"
                              onClick={() => setFilterKategori(kat)}
                              className={`w-full inline-flex items-center gap-2 text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                                filterKategori === kat
                                  ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                                  : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span>{kat}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </FilterDropdown>
                  <span className="text-xs font-semibold text-[#577364]">
                    {filterKategori === 'Semua' ? 'Semua Kategori' : filterKategori}
                  </span>
                </div>
              </div>
            </div>

            {/* Product Grid (2-4 Columns GrabMart/Alfamart Cards) */}
            {loadingProduk ? (
              <div className="rounded-2xl bg-white border border-[#E2E6D8] p-10 text-center text-sm text-[#436152]">
                Memuat katalog produk segar...
              </div>
            ) : filteredProduk.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E2E6D8] p-10 text-center space-y-2">
                <Package className="w-10 h-10 text-[#96AA9E] mx-auto" />
                <p className="text-sm font-semibold text-[#577364]">Belum ada produk yang cocok.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {filteredProduk.map((p) => {
                  const qtyInCart = cart[p.id] || 0;
                  const style = KATEGORI_STYLE[p.kategori] || KATEGORI_STYLE.Sayuran;
                  const Icon = style.Icon;
                  const stokNum = Number(p.stok || 0);

                  return (
                    <div
                      key={p.id}
                      className="rounded-none bg-white border border-[#E2E6D8] hover:border-[#B8C9B0] hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {/* Visual Product Thumbnail */}
                        <div
                          className={`relative h-28 sm:h-32 bg-gradient-to-br ${style.bg} flex items-center justify-center overflow-hidden`}
                        >
                          {p.gambar_url ? (
                            <img
                              src={p.gambar_url}
                              alt={p.nama_produk}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div
                              className={`w-12 h-12 rounded-none ${style.iconBg} flex items-center justify-center shadow-sm`}
                            >
                              <Icon className="w-6 h-6" />
                            </div>
                          )}

                          <span
                            className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${style.badge}`}
                          >
                            {p.kategori}
                          </span>

                          <span
                            className={`absolute bottom-2 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-2xs ${
                              stokNum > 0
                                ? 'bg-white/95 text-[#0F4C36]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {stokNum > 0 ? `Stok ${p.stok}` : 'Pre-Order'}
                          </span>
                        </div>

                        {/* Info */}
                        <div className="p-3 sm:p-3.5 space-y-1">
                          <h3 className="font-display text-sm font-extrabold text-[#0F4C36] line-clamp-2 min-h-[2.5rem]">
                            {p.nama_produk}
                          </h3>
                          <p className="text-sm sm:text-base font-extrabold text-[#F06418]">
                            {formatRupiah(p.harga_jual)}
                            <span className="text-[11px] font-semibold text-[#577364]"> / {p.satuan}</span>
                          </p>
                        </div>
                      </div>

                      {/* GrabMart / Alfamart Add / Stepper */}
                      <div className="px-3 pb-3 pt-1">
                        {qtyInCart === 0 ? (
                          <button
                            type="button"
                            onClick={() => adjustQty(p.id, 1)}
                            className="w-full py-2 rounded-none bg-[#0F4C36] hover:bg-[#146346] active:scale-[0.98] text-white text-xs font-extrabold transition-all inline-flex items-center justify-center gap-1.5 shadow-2xs"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah</span>
                          </button>
                        ) : (
                          <div className="flex items-center justify-between bg-[#EBF5D6] border border-[#A3D929] rounded-none p-1">
                            <button
                              type="button"
                              onClick={() => adjustQty(p.id, -1)}
                              className="w-7 h-7 rounded-none bg-white text-[#0F4C36] flex items-center justify-center hover:bg-[#FAF7E8] shadow-2xs"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-extrabold text-[#0F4C36]">
                              {qtyInCart} {p.satuan}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustQty(p.id, 1)}
                              className="w-7 h-7 rounded-none bg-[#0F4C36] text-white flex items-center justify-center hover:bg-[#146346] shadow-2xs"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PESANAN SAYA */}
        {activeTab === 'pesanan' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F4C36]">
                  Riwayat Pesanan Saya
                </h2>
                <p className="text-xs text-[#577364]">
                  Pesanan Anda langsung masuk ke daftar Pencatatan Pesanan pengurus.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('belanja')}
                className="px-4 py-2 rounded-full bg-[#0F4C36] text-white text-xs font-extrabold"
              >
                + Belanja Lagi
              </button>
            </div>

            {loadingPesanan ? (
              <div className="rounded-2xl bg-white border border-[#E2E6D8] p-8 text-center text-sm text-[#436152]">
                Memuat daftar pesanan Anda...
              </div>
            ) : pesananList.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E2E6D8] p-10 text-center space-y-3">
                <ClipboardList className="w-10 h-10 text-[#96AA9E] mx-auto" />
                <p className="text-sm text-[#577364]">Anda belum memiliki pesanan hasil panen.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('belanja')}
                  className="px-5 py-2.5 rounded-full bg-[#F06418] text-white text-xs font-extrabold"
                >
                  Belanja Sekarang
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pesananList.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-white border border-[#E2E6D8] p-5 space-y-3 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#0F4C36]">{order.no_pesanan}</p>
                        <p className="text-[11px] text-[#577364] flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            Dipesan: {formatTanggal(order.tanggal_pesan)}
                            {order.tanggal_ambil_kirim
                              ? ` • Ambil/Kirim: ${formatTanggal(order.tanggal_ambil_kirim)}`
                              : ''}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 justify-end">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            STATUS_PESANAN_BADGE[order.status_pesanan] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {order.status_pesanan}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            STATUS_BAYAR_BADGE[order.status_bayar] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {order.status_bayar}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 border-t border-[#F1F3EA] pt-2.5">
                      {(order.items || []).map((it) => (
                        <div key={it.id} className="flex justify-between text-xs text-[#436152]">
                          <span>
                            {it.nama_item} ({it.qty} {it.satuan})
                          </span>
                          <span className="font-bold text-[#0F4C36]">{formatRupiah(it.subtotal)}</span>
                        </div>
                      ))}
                    </div>

                    {order.catatan && (
                      <p className="text-[11px] text-[#577364] bg-[#FAF7E8] px-3 py-1.5 rounded-xl">
                        Catatan: {order.catatan}
                      </p>
                    )}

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

        {/* TAB 3: TABUNGAN PRIBADI (READ-ONLY) */}
        {activeTab === 'tabungan' && (
          <div className="space-y-6">
            {loadingTabungan ? (
              <div className="rounded-2xl bg-white border border-[#E2E6D8] p-8 text-center text-sm text-[#436152]">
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
                  <div className="rounded-2xl bg-white border border-[#E2E6D8] p-5 space-y-4">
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

                  <div className="rounded-2xl bg-white border border-[#E2E6D8] p-5 space-y-4">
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
      </main>

      {/* GrabMart / GoMart Floating Checkout Bar */}
      {activeTab === 'belanja' && cartItems.length > 0 && (
        <div className="fixed bottom-20 md:bottom-5 inset-x-3 md:inset-x-auto md:right-6 z-40 md:w-[380px]">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full rounded-2xl bg-[#0F4C36] hover:bg-[#146346] text-white px-4 py-3.5 shadow-[0_12px_30px_rgba(15,76,54,0.35)] flex items-center justify-between gap-3 transition-transform active:scale-[0.99]"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="w-9 h-9 rounded-xl bg-[#A3D929] text-[#0F4C36] flex items-center justify-center font-extrabold text-sm">
                {cartItems.length}
              </div>
              <div>
                <p className="text-[11px] text-white/80 font-semibold">
                  {totalQty} item di keranjang
                </p>
                <p className="font-display text-sm font-extrabold">{formatRupiah(totalCart)}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#F06418] text-white text-xs font-extrabold">
              <span>Pesan</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* Slide-over Cart & Checkout Modal */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#E2E6D8] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-[#F06418]" />
                <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
                  Keranjang Belanja
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {cartItems.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <ShoppingBag className="w-12 h-12 text-[#96AA9E] mx-auto" />
                    <p className="text-sm font-semibold text-[#577364]">
                      Keranjang masih kosong. Yuk pilih hasil panen segar!
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {cartItems.map(({ produk, qty, subtotal }) => (
                        <div
                          key={produk.id}
                          className="p-3 rounded-2xl bg-[#F6F8F3] border border-[#E2E6D8] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-extrabold text-[#0F4C36] truncate">
                              {produk.nama_produk}
                            </p>
                            <p className="text-xs text-[#577364]">
                              {formatRupiah(produk.harga_jual)} / {produk.satuan}
                            </p>
                            <p className="text-xs font-extrabold text-[#F06418] mt-0.5">
                              {formatRupiah(subtotal)}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustQty(produk.id, -1)}
                              className="w-7 h-7 rounded-lg bg-white border border-[#D6DFC8] flex items-center justify-center text-[#0F4C36]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-extrabold text-[#0F4C36]">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustQty(produk.id, 1)}
                              className="w-7 h-7 rounded-lg bg-[#0F4C36] text-white flex items-center justify-center"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCart(produk.id)}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 ml-1"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-3 pt-3 border-t border-[#E2E6D8]">
                      <div>
                        <label className="block text-xs font-bold text-[#0F4C36] mb-1">
                          Rencana Ambil / Kirim (Opsional)
                        </label>
                        <input
                          type="date"
                          value={tanggalAmbil}
                          onChange={(e) => setTanggalAmbil(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36]"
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
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36]"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {cartItems.length > 0 && (
                <div className="p-5 border-t border-[#E2E6D8] bg-[#FAF7E8] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#436152]">Total Estimasi</span>
                    <span className="font-display text-xl font-extrabold text-[#0F4C36]">
                      {formatRupiah(totalCart)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="w-full py-3.5 rounded-2xl bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-sm font-extrabold shadow-md transition-colors"
                  >
                    {submittingOrder ? 'Mengirim Pesanan...' : 'Pesan Sekarang'}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation (Warga) */}
      <nav
        aria-label="Navigasi cepat warga"
        className="fixed bottom-3 inset-x-3 z-40 md:hidden"
      >
        <div className="relative bg-white/95 backdrop-blur-md border border-[#D6DFC8] rounded-[22px] shadow-[0_12px_32px_-6px_rgba(15,76,54,0.22)] h-14 px-2 grid grid-cols-4 items-center">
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
