import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Apple,
  ArrowDownLeft,
  Banknote,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Cookie,
  Download,
  Drumstick,
  Fish,
  Leaf,
  LogOut,
  Menu,
  MessageCircle,
  Minus,
  Package,
  Plus,
  QrCode,
  Receipt,
  Recycle,
  Scale,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, formatTanggal, getApiErrorMessage } from '../lib/klienApi';
import { buildWhatsAppUrl, isMobileDevice } from '../lib/whatsapp';
import { useAuth } from '../context/KonteksAutentikasi';
import { useAutoSync } from '../hooks/useAutoSync';
import FilterDropdown from '../components/FilterDropdown';
import BarcodeStruk from '../components/BarcodeStruk';
import SmoothImage from '../components/SmoothImage';
import patternGinkgoHijau from '../assets/pattern-ginkgo-hijau.jpg';
import bgTabUntukmu from '../assets/bg-tab-untukmu.jpg';
import bgTabBuruan from '../assets/bg-tab-buruan.jpg';
import bgTabTabungan from '../assets/bg-tab-tabungan.jpg';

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

const KATEGORI_LIST = ['Semua', 'Sayuran', 'Buah', 'Perikanan', 'Olahan', 'Ternak'];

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
  Ternak: {
    bg: 'from-rose-50 to-red-100/80',
    iconBg: 'bg-rose-600 text-white',
    badge: 'bg-rose-100 text-rose-800',
    Icon: Drumstick,
  },
};

const WARGA_THEMES = {
  belanja: {
    backdrop: 'bg-[#EA580C]',
    pageBg: 'bg-[#FFF7ED]',
    bgImage: bgTabBuruan,
    bgPosition: 'center 45%',
    overlay: 'bg-gradient-to-b from-[#9A3412]/30 via-transparent to-[#C2410C]/20',
    activeTabClass: 'bg-white text-[#EA580C] shadow-xs',
    accentText: 'text-[#EA580C]',
  },
  pesanan: {
    backdrop: 'bg-[#B91C1C]',
    pageBg: 'bg-[#FFF5F5]',
    bgImage: bgTabUntukmu,
    bgPosition: 'center 35%',
    overlay: 'bg-gradient-to-b from-[#7F1D1D]/40 via-transparent to-[#7F1D1D]/25',
    activeTabClass: 'bg-white text-[#B91C1C] shadow-xs',
    accentText: 'text-[#B91C1C]',
  },
  tabungan: {
    backdrop: 'bg-[#0284C7]',
    pageBg: 'bg-[#F0F9FF]',
    bgImage: bgTabTabungan,
    bgPosition: 'center',
    overlay: 'bg-gradient-to-b from-[#0369A1]/35 via-transparent to-[#0284C7]/25',
    activeTabClass: 'bg-white text-[#0284C7] shadow-xs',
    accentText: 'text-[#0284C7]',
  },
};

export default function HalamanPortalWarga() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('belanja');
  const [mobileOpen, setMobileOpen] = useState(false);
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
  const [qrisModalOpen, setQrisModalOpen] = useState(false);
  const [qrisImgError, setQrisImgError] = useState(false);

  const [pesananList, setPesananList] = useState([]);
  const [loadingPesanan, setLoadingPesanan] = useState(true);
  const [openStrukIds, setOpenStrukIds] = useState({});

  const toggleStruk = (orderId) => {
    setOpenStrukIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const fetchTabungan = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoadingTabungan(true);
      setTabunganError('');
    }
    try {
      const { data } = await api.get('/warga-portal/tabungan');
      setTabunganData(data?.data || null);
      if (silent) setTabunganError('');
    } catch (err) {
      if (!silent) {
        setTabunganError(getApiErrorMessage(err, 'Gagal memuat data tabungan pribadi.'));
      }
    } finally {
      if (!silent) setLoadingTabungan(false);
    }
  }, []);

  const fetchProduk = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingProduk(true);
    try {
      const { data } = await api.get('/warga-portal/produk');
      setProdukList(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      if (!silent) toast.error(getApiErrorMessage(err, 'Gagal memuat produk panen.'));
    } finally {
      if (!silent) setLoadingProduk(false);
    }
  }, []);

  const fetchPesanan = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingPesanan(true);
    try {
      const { data } = await api.get('/warga-portal/pesanan');
      setPesananList(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      if (!silent) toast.error(getApiErrorMessage(err, 'Gagal memuat riwayat pesanan.'));
    } finally {
      if (!silent) setLoadingPesanan(false);
    }
  }, []);

  const syncPortalSilent = useCallback(() => {
    fetchTabungan({ silent: true });
    fetchProduk({ silent: true });
    fetchPesanan({ silent: true });
  }, [fetchTabungan, fetchProduk, fetchPesanan]);

  useEffect(() => {
    fetchTabungan();
    fetchProduk();
    fetchPesanan();
  }, [fetchTabungan, fetchProduk, fetchPesanan]);

  useAutoSync(syncPortalSilent, 12000);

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
    const produk = produkList.find((p) => p.id === produkId);
    const maxStok = Number(produk?.stok || 0);
    const currentQty = cart[produkId] || 0;

    if (delta > 0 && maxStok <= 0) {
      toast.error(`Stok ${produk?.nama_produk || 'produk'} sudah habis.`);
      return;
    }
    if (delta > 0 && currentQty + delta > maxStok) {
      toast.error(`Stok ${produk?.nama_produk || 'produk'} hanya tersisa ${maxStok} ${produk?.satuan || ''}.`);
      return;
    }

    setCart((prev) => {
      const nextQty = Math.max(0, Math.min(maxStok, (prev[produkId] || 0) + delta));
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

  const handleSubmitOrder = (e) => {
    e.preventDefault();
    if (cartItems.length === 0 || submittingOrder) return;
    setCartOpen(false);
    setQrisModalOpen(true);
  };

  const confirmOrderPayment = async (metodePembayaran) => {
    if (cartItems.length === 0 || submittingOrder) return;
    setSubmittingOrder(true);
    try {
      const payload = {
        items: cartItems.map((it) => ({ produk_id: it.produk.id, qty: it.qty })),
        tanggal_ambil_kirim: tanggalAmbil || null,
        catatan: catatanOrder.trim(),
        metode_pembayaran: metodePembayaran,
      };
      const { data } = await api.post('/warga-portal/pesanan', payload);
      toast.success(data?.message || 'Pesanan berhasil dikirim ke Pencatatan Pesanan!');
      setCart({});
      setTanggalAmbil('');
      setCatatanOrder('');
      setQrisModalOpen(false);
      await Promise.all([fetchPesanan(), fetchProduk()]);
      setActiveTab('pesanan');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal mengirim pesanan.'));
      fetchProduk();
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/home', { replace: true });
  };

  const warga = tabunganData?.warga;
  const initial = String(user?.nama || 'W').charAt(0).toUpperCase();
  const unpaidOrders = useMemo(
    () => pesananList.filter((o) => o.status_bayar !== 'SUDAH_BAYAR' && o.status_pesanan !== 'DIBATALKAN'),
    [pesananList]
  );
  const totalUnpaidTagihan = useMemo(
    () => unpaidOrders.reduce((sum, o) => sum + Number(o.sisa_tagihan ?? o.total_nominal ?? 0), 0),
    [unpaidOrders]
  );

  const navItems = [
    { id: 'belanja', label: 'Belanja Mart', icon: ShoppingBag },
    { id: 'pesanan', label: 'Riwayat Pesanan', icon: ClipboardList, badge: pesananList.length },
    { id: 'tabungan', label: 'Tabungan Saya', icon: Wallet },
  ];

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (tabId === 'belanja') fetchProduk();
    else if (tabId === 'pesanan') fetchPesanan();
    else if (tabId === 'tabungan') fetchTabungan();
  };

  const wargaTheme = WARGA_THEMES[activeTab] || WARGA_THEMES.belanja;

  return (
    <div className={`min-h-screen flex flex-col ${wargaTheme.pageBg} text-[#151719] transition-colors duration-300`}>
      {/* Full-Bleed Hero Header + Tabs (Menyamai Tampilan Admin) */}
      <section className={`relative overflow-hidden ${wargaTheme.backdrop} shadow-sm transition-colors duration-300 no-print`}>
        {Object.entries(WARGA_THEMES).map(([key, item]) => (
          <img
            key={key}
            src={item.bgImage}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="sync"
            fetchPriority={activeTab === key ? 'high' : 'low'}
            className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
              activeTab === key ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ objectPosition: item.bgPosition || 'center' }}
          />
        ))}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${wargaTheme.overlay}`}
        />

        <div className="relative z-10 max-w-7xl mx-auto min-h-[220px] sm:min-h-[300px] lg:min-h-[440px] xl:min-h-[500px] flex flex-col justify-between">
          {/* Top Bar */}
          <div className="px-4 pt-3.5 pb-3 lg:px-8 lg:pt-5">
            <div className="flex items-center justify-between gap-3 text-white">
              <button
                type="button"
                onClick={() => selectTab('belanja')}
                className="flex items-center gap-2.5 shrink-0 text-left"
              >
                <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-xs">
                  <img src="/bh%201.png" alt="SakuBumi" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0 leading-tight drop-shadow-xs">
                  <p className="text-[10px] opacity-90 font-medium">Portal Warga • {user?.nama}</p>
                  <p className="text-xs lg:text-sm font-extrabold truncate">
                    SakuBumi • Bumi Hade RW 11
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="hidden lg:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white text-xs font-extrabold shadow-xs transition-colors"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Keranjang</span>
                  {cartItems.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-white text-[#DB2777] text-[10px] font-extrabold">
                      {cartItems.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Keluar dari akun"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-black/25 hover:bg-rose-500/90 hover:text-white backdrop-blur-xs text-xs font-bold transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Keluar</span>
                </button>
              </div>
            </div>
          </div>

          {/* Horizontal Category Tabs (Menempel di Bawah Gambar) */}
          <div className="flex items-end gap-1 overflow-x-auto no-scrollbar px-4 lg:px-8 pt-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`flex flex-col items-center gap-1 px-4 py-2 text-[11px] font-extrabold whitespace-nowrap rounded-t-2xl transition-all ${
                    isActive
                      ? wargaTheme.activeTabClass
                      : 'text-white opacity-90 hover:opacity-100 drop-shadow-xs'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-4 h-4" />
                    {item.badge > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EC4899] text-white text-[9px] font-extrabold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 pt-4 pb-24 sm:px-6 sm:pt-6 sm:pb-24 lg:px-8 lg:py-6 space-y-5">
          {unpaidOrders.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-amber-950">
                    Pengingat Pembayaran: Anda memiliki {unpaidOrders.length} pesanan yang belum lunas
                  </p>
                  <p className="text-[11px] sm:text-xs text-amber-800 mt-0.5">
                    Total sisa tagihan: <strong className="text-rose-700">{formatRupiah(totalUnpaidTagihan)}</strong>. Silakan selesaikan pembayaran melalui kasir/pengurus atau QRIS.
                  </p>
                </div>
              </div>
              {activeTab !== 'pesanan' && (
                <button
                  type="button"
                  onClick={() => selectTab('pesanan')}
                  className="self-start sm:self-center px-4 py-2 rounded-full bg-[#EC4899] hover:bg-[#DB2777] text-white text-xs font-extrabold shadow-xs transition-colors shrink-0"
                >
                  Lihat Tagihan
                </button>
              )}
            </div>
          )}

          {/* TAB 1: BELANJA MART */}
          {activeTab === 'belanja' && (
            <div className="space-y-5">
              {/* Search & Pink FilterDropdown (matching Buruan Sae theme) */}
              <div className="bg-white rounded-2xl border border-[#FED7AA] p-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#EA580C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchProduk}
                      onChange={(e) => setSearchProduk(e.target.value)}
                      placeholder="Cari nama produk atau kode PRD..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-sm text-[#7C2D12] placeholder:text-[#9A3412]/60 focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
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
                        <div className="grid grid-cols-2 gap-1.5">
                          {KATEGORI_LIST.map((kat) => {
                            const style = KATEGORI_STYLE[kat];
                            const Icon = style?.Icon || Package;
                            return (
                              <button
                                key={kat}
                                type="button"
                                onClick={() => setFilterKategori(kat)}
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${filterKategori === kat
                                  ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                                  : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                                  }`}
                              >
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{kat}</span>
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

              {/* Section Header */}
              <div className="flex items-center justify-between px-0.5">
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#EA580C]">
                  {filterKategori === 'Semua' ? 'Semua Produk Panen' : `Kategori ${filterKategori}`}
                </h2>
                <span className="text-xs font-bold text-[#9A3412]/80">
                  {filteredProduk.length} produk
                </span>
              </div>

              {/* Product Grid (GrabMart-style Cards) */}
              {loadingProduk ? (
                <div className="rounded-2xl bg-white border border-[#E2E6D8] p-10 text-center text-sm text-[#436152] shadow-xs">
                  Memuat katalog produk segar...
                </div>
              ) : filteredProduk.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E2E6D8] p-10 text-center space-y-2 shadow-xs">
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
                    const isHabis = stokNum <= 0;

                    return (
                      <div
                        key={p.id}
                        className={`group rounded-none bg-white border border-[#E2E6D8] transition-all overflow-hidden flex flex-col justify-between shadow-xs ${isHabis ? 'opacity-80' : 'hover:border-[#A3D929] hover:-translate-y-0.5 hover:shadow-md'
                          }`}
                      >
                        <div>
                          {/* GrabMart Thumbnail + Floating Action */}
                          <div
                            className={`relative h-32 sm:h-36 bg-gradient-to-br ${style.bg} flex items-center justify-center overflow-hidden`}
                          >
                            {p.gambar_url ? (
                              <SmoothImage
                                src={p.gambar_url}
                                alt={p.nama_produk}
                                eager
                                className={`w-full h-full object-cover transition-transform duration-300 ${isHabis ? 'grayscale opacity-60' : 'group-hover:scale-105'
                                  }`}
                              />
                            ) : (
                              <div className="relative flex items-center justify-center">
                                <span className="absolute w-20 h-20 rounded-full bg-white/40" />
                                <div
                                  className={`relative w-13 h-13 rounded-none ${style.iconBg} flex items-center justify-center shadow-sm ${isHabis ? 'grayscale opacity-60' : 'group-hover:scale-105 transition-transform'
                                    }`}
                                >
                                  <Icon className="w-6 h-6" />
                                </div>
                              </div>
                            )}

                            {/* Top-left Category Tag */}
                            <span
                              className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-2xs ${style.badge}`}
                            >
                              {p.kategori}
                            </span>

                            {/* Sold Out Overlay or Floating '+' Button */}
                            {isHabis ? (
                              <div className="absolute inset-0 bg-slate-900/20 flex items-center justify-center">
                                <span className="px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold shadow-md">
                                  Stok Habis
                                </span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={qtyInCart >= stokNum}
                                onClick={() => adjustQty(p.id, 1)}
                                aria-label={`Tambah ${p.nama_produk}`}
                                className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-45 disabled:cursor-not-allowed active:scale-95 text-white shadow-lg flex items-center justify-center transition-all"
                              >
                                <Plus className="w-4 h-4" strokeWidth={2.75} />
                                {qtyInCart > 0 && (
                                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#DB2777] text-[10px] font-extrabold flex items-center justify-center shadow-xs ring-2 ring-[#EC4899] tabular-nums">
                                    {qtyInCart}
                                  </span>
                                )}
                              </button>
                            )}
                          </div>

                          {/* Card Info (Price-first GrabMart hierarchy) */}
                          <div className="p-3 sm:p-3.5 space-y-1.5">
                            <p className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36] leading-tight">
                              {formatRupiah(p.harga_jual)}
                              <span className="text-[11px] font-semibold text-[#577364]">
                                {' '}/ {p.satuan}
                                {Number(p.berat_gram) > 0 ? ` (${p.berat_gram} gr)` : ''}
                              </span>
                            </p>
                            <h3 className="text-xs sm:text-sm font-bold text-[#151719] line-clamp-2 min-h-[2.25rem]">
                              {p.nama_produk}
                            </h3>
                            <div className="flex items-center justify-between pt-0.5">
                              <span className="text-[10px] font-bold text-[#577364]">
                                {p.kode_produk}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isHabis
                                  ? 'bg-rose-100 text-rose-700'
                                  : stokNum <= 5
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-[#EBF5D6] text-[#0F4C36]'
                                  }`}
                              >
                                {isHabis ? 'Habis' : `Stok ${p.stok}`}
                              </span>
                            </div>
                          </div>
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
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#B91C1C]">
                    Riwayat Pesanan Saya
                  </h1>
                  <p className="text-xs text-slate-600">
                    Pesanan Anda langsung masuk ke daftar Pencatatan Pesanan pengurus.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => selectTab('belanja')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EC4899] hover:bg-[#DB2777] text-white text-xs font-extrabold shadow-xs transition-colors shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Belanja Lagi</span>
                </button>
              </div>

              {loadingPesanan ? (
                <div className="rounded-2xl bg-white border border-[#E2E6D8] p-8 text-center text-sm text-[#436152] shadow-xs">
                  Memuat daftar pesanan Anda...
                </div>
              ) : pesananList.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E2E6D8] p-10 text-center space-y-3 shadow-xs">
                  <ClipboardList className="w-10 h-10 text-[#96AA9E] mx-auto" />
                  <p className="text-sm text-[#577364]">Anda belum memiliki pesanan hasil panen.</p>
                  <button
                    type="button"
                    onClick={() => selectTab('belanja')}
                    className="px-5 py-2.5 rounded-full bg-[#EC4899] hover:bg-[#DB2777] text-white text-xs font-extrabold transition-colors"
                  >
                    Belanja Sekarang
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {pesananList.map((order) => {
                    const isStrukOpen = Boolean(openStrukIds[order.id]);
                    const itemCount = (order.items || []).length;

                    return (
                      <div
                        key={order.id}
                        className="rounded-2xl bg-white border border-[#FECACA] shadow-xs overflow-hidden transition-all"
                      >
                        {/* Ringkasan Pesanan (Tanggal, Bulan, Tahun + Tombol Lihat/Tutup Struk) */}
                        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-11 h-11 rounded-2xl bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center shrink-0">
                              <Calendar className="w-5 h-5" />
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-sm sm:text-base font-extrabold text-[#B91C1C]">
                                  {formatTanggal(order.tanggal_pesan)}
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS_PESANAN_BADGE[order.status_pesanan] || 'bg-slate-100 text-slate-700'
                                    }`}
                                >
                                  {order.status_pesanan}
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS_BAYAR_BADGE[order.status_bayar] || 'bg-slate-100 text-slate-700'
                                    }`}
                                >
                                  {order.status_bayar === 'SUDAH_BAYAR' ? 'LUNAS' : 'BELUM BAYAR'}
                                </span>
                              </div>

                              <p className="text-xs text-slate-600 font-medium">
                                <span className="font-bold text-[#B91C1C]">{order.no_pesanan}</span>
                                {' • '}
                                {itemCount} item
                                {order.tanggal_ambil_kirim
                                  ? ` • Ambil/Kirim: ${formatTanggal(order.tanggal_ambil_kirim)}`
                                  : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#FEE2E2]">
                            <div className="text-left sm:text-right">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                Total
                              </p>
                              <p className="font-display text-base sm:text-lg font-extrabold text-[#B91C1C]">
                                {formatRupiah(order.total_nominal)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleStruk(order.id)}
                              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold transition-all shrink-0 ${isStrukOpen
                                ? 'bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]'
                                : 'bg-[#EC4899] hover:bg-[#DB2777] text-white shadow-xs'
                                }`}
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              <span>{isStrukOpen ? 'Tutup Struk' : 'Lihat Struk'}</span>
                              {isStrukOpen ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Tampilan Struk (Muncul hanya saat klik Lihat Struk) */}
                        {isStrukOpen && (
                          <div className="bg-[#FAF7E8] border-t border-[#E2E6D8] p-4 sm:p-6">
                            <div className="max-w-md mx-auto relative bg-white rounded-3xl border border-[#E2E6D8] shadow-md overflow-hidden">
                              {/* Receipt Top Header */}
                              <div className="px-6 pt-6 pb-4 text-center space-y-2">
                                <img
                                  src="/bh%202.png"
                                  alt="SakuBumi"
                                  className="w-14 h-14 object-contain mx-auto"
                                />
                                <div>
                                  <h3 className="font-display text-lg font-extrabold text-[#0F4C36]">
                                    Terima kasih!
                                  </h3>
                                  <p className="text-[11px] text-[#577364] font-medium">
                                    Struk Resmi Buruan Sae • SakuBumi RW 11
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-1.5 justify-center pt-0.5">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS_PESANAN_BADGE[order.status_pesanan] || 'bg-slate-100 text-slate-700'
                                      }`}
                                  >
                                    {order.status_pesanan}
                                  </span>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS_BAYAR_BADGE[order.status_bayar] || 'bg-slate-100 text-slate-700'
                                      }`}
                                  >
                                    {order.status_bayar === 'SUDAH_BAYAR' ? 'LUNAS' : 'BELUM BAYAR'}
                                  </span>
                                </div>
                              </div>

                              {/* Dashed Divider with Ticket Cutouts */}
                              <div className="relative flex items-center px-6">
                                <span className="absolute -left-3 w-6 h-6 rounded-full bg-[#FAF7E8] border-r border-[#E2E6D8]" />
                                <div className="w-full border-t-2 border-dashed border-[#E2E6D8]" />
                                <span className="absolute -right-3 w-6 h-6 rounded-full bg-[#FAF7E8] border-l border-[#E2E6D8]" />
                              </div>

                              {/* Receipt Body */}
                              <div className="px-6 py-4 space-y-4">
                                <div className="grid grid-cols-2 gap-3 text-left">
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#577364]">
                                      No. Pesanan
                                    </p>
                                    <p className="text-xs font-extrabold text-[#0F4C36] mt-0.5">
                                      {order.no_pesanan}
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#577364]">
                                      Total Bayar
                                    </p>
                                    <p className="font-display text-base font-extrabold text-[#F06418] mt-0.5">
                                      {formatRupiah(order.total_nominal)}
                                    </p>
                                  </div>
                                </div>

                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#577364]">
                                    Tanggal &amp; Jadwal
                                  </p>
                                  <p className="text-xs font-bold text-[#0F4C36] mt-0.5 flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-[#577364]" />
                                    <span>
                                      {formatTanggal(order.tanggal_pesan)}
                                      {order.tanggal_ambil_kirim
                                        ? ` • Ambil/Kirim: ${formatTanggal(order.tanggal_ambil_kirim)}`
                                        : ''}
                                    </span>
                                  </p>
                                </div>

                                {/* Buyer & Payment Pill */}
                                <div className="rounded-2xl bg-[#FAF7E8] border border-[#E2E6D8] px-3.5 py-2.5 flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-xl bg-[#A3D929] text-[#0F4C36] font-extrabold text-xs flex items-center justify-center shrink-0">
                                    {initial}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-[#0F4C36] truncate">
                                      {order.nama_pemesan || user?.nama}
                                    </p>
                                    <p className="text-[11px] text-[#577364]">
                                      {order.status_bayar === 'SUDAH_BAYAR'
                                        ? 'Dibayar via QRIS • Lunas'
                                        : 'Bayar Cash saat ambil/antar'}
                                    </p>
                                  </div>
                                </div>

                                {/* Itemized List */}
                                <div className="space-y-2 border-t border-dashed border-[#D6DFC8] pt-3">
                                  <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-[#577364]">
                                    <span>Rincian Item</span>
                                    <span>Subtotal</span>
                                  </div>
                                  {(order.items || []).map((it) => (
                                    <div key={it.id} className="flex justify-between text-xs text-[#436152]">
                                      <span>
                                        {it.nama_item}{' '}
                                        <span className="text-[#577364]">
                                          ({it.qty} {it.satuan})
                                        </span>
                                      </span>
                                      <span className="font-bold text-[#0F4C36]">
                                        {formatRupiah(it.subtotal)}
                                      </span>
                                    </div>
                                  ))}
                                  <div className="flex justify-between items-center pt-2 border-t border-[#F1F3EA]">
                                    <span className="text-xs font-extrabold text-[#0F4C36]">Total</span>
                                    <span className="font-display text-base font-extrabold text-[#F06418]">
                                      {formatRupiah(order.total_nominal)}
                                    </span>
                                  </div>
                                </div>

                                {order.catatan && (
                                  <p className="text-[11px] text-[#577364] bg-[#FAF7E8] px-3 py-2 rounded-xl border border-[#E2E6D8]">
                                    Catatan: {order.catatan}
                                  </p>
                                )}
                              </div>

                              {/* Tear-off Dashed Divider with Ticket Cutouts */}
                              <div className="relative flex items-center px-6">
                                <span className="absolute -left-3 w-6 h-6 rounded-full bg-[#FAF7E8] border-r border-[#E2E6D8]" />
                                <div className="w-full border-t-2 border-dashed border-[#E2E6D8]" />
                                <span className="absolute -right-3 w-6 h-6 rounded-full bg-[#FAF7E8] border-l border-[#E2E6D8]" />
                              </div>

                              {/* Barcode & Tutup Struk Footer */}
                              <div className="px-6 pt-4 pb-5 bg-white space-y-3">
                                <BarcodeStruk value={order.no_pesanan} />
                                <button
                                  type="button"
                                  onClick={() => toggleStruk(order.id)}
                                  className="w-full py-2 rounded-xl bg-[#FAF7E8] hover:bg-[#EBF5D6] border border-[#D6DFC8] text-xs font-extrabold text-[#0F4C36] transition-colors"
                                >
                                  Tutup Struk
                                </button>
                              </div>

                              {/* Scalloped Bottom Edge */}
                              <div className="flex justify-around -mb-2.5 px-3 pointer-events-none">
                                {Array.from({ length: 10 }).map((_, i) => (
                                  <span
                                    key={i}
                                    className="w-4 h-4 rounded-full bg-[#FAF7E8] border-t border-[#E2E6D8]"
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TABUNGAN PRIBADI (READ-ONLY) */}
          {activeTab === 'tabungan' && (
            <div className="space-y-6">
              {loadingTabungan ? (
                <div className="rounded-2xl bg-white border border-[#E2E6D8] p-8 text-center text-sm text-[#436152] shadow-xs">
                  Memuat data tabungan pribadi...
                </div>
              ) : tabunganError ? (
                <div className="rounded-2xl bg-white border border-rose-200 p-6 text-sm text-rose-700 shadow-xs">
                  {tabunganError}
                </div>
              ) : (
                <>
                  {/* Top Summary Grid (Biru Dominan Tema Tabungan) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    {/* Left: Digital Savings Card (Biru Ginkgo) */}
                    <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#BAE6FD] via-[#7DD3FC] to-[#38BDF8] text-[#0C4A6E] p-6 sm:p-7 shadow-sm relative overflow-hidden flex flex-col justify-between">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35 mix-blend-luminosity"
                        style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
                      />

                      <div className="relative z-10 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0369A1]/90">
                            Saldo Bank Sampah Aktif
                          </p>
                          <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mt-1 text-[#0C4A6E]">
                            {formatRupiah(warga?.saldo_bank_sampah)}
                          </p>
                        </div>

                        {warga?.kode_warga && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0284C7] text-white text-xs font-extrabold shadow-2xs shrink-0">
                            <Wallet className="w-3.5 h-3.5" />
                            <span>{warga.kode_warga}</span>
                          </span>
                        )}
                      </div>

                      <div className="relative z-10 mt-6 pt-4 border-t border-[#0C4A6E]/15 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0369A1]/80">
                            Pemilik Rekening
                          </p>
                          <p className="text-sm font-extrabold text-[#0C4A6E]">
                            {warga?.nama_warga || user?.nama}
                          </p>
                          {warga?.alamat_blok && (
                            <p className="text-xs font-semibold text-[#0369A1]/90">{warga.alamat_blok}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 text-[#0C4A6E] text-[11px] font-extrabold">
                            <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
                            <span>Rekening Aktif</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: 2 Clean Open KPI Rows (Divider Lines Only - Tema Biru) */}
                    <div className="lg:col-span-5 flex flex-col justify-center divide-y divide-[#BAE6FD] px-1">
                      <div className="py-3.5 first:pt-1 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
                            <ArrowDownLeft className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-slate-600">Total Pemasukan</p>
                            <p className="font-display text-base sm:text-lg font-extrabold text-[#0C4A6E]">
                              {formatRupiah(
                                (tabunganData?.riwayat_setoran || []).reduce(
                                  (sum, s) => sum + Number(s.total_nominal_warga || 0),
                                  0
                                )
                              )}
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0284C7] text-[10px] font-extrabold">
                          Setoran
                        </span>
                      </div>

                      <div className="py-3.5 last:pb-1 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
                            <Scale className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-slate-600">Sampah Terkumpul</p>
                            <p className="font-display text-base sm:text-lg font-extrabold text-[#0C4A6E]">
                              {warga?.total_berat_disetor || 0} kg
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0284C7] text-[10px] font-extrabold">
                          {warga?.jumlah_setoran || 0}x setor
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Info Pembagian Saldo Akhir Tahun */}
                  <div className="rounded-2xl bg-[#E0F2FE]/60 border border-[#BAE6FD] p-4 sm:p-5 flex items-start gap-3.5 shadow-2xs">
                    <div className="w-10 h-10 rounded-xl bg-[#0284C7] text-white flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-display text-sm sm:text-base font-extrabold text-[#0C4A6E]">
                        Apakah hari ini sudah akhir tahun, dan saldo sudah dibagikan ke warga?
                      </p>
                      <p className="text-xs text-[#0369A1] leading-relaxed">
                        Saldo tabungan Anda tercatat otomatis dari setiap setoran sampah. Pembagian saldo tabungan kepada warga dilakukan pada akhir tahun oleh pengurus Bumi Hade RW 11.
                      </p>
                    </div>
                  </div>

                  {/* Riwayat Setoran Sampah */}
                  <div className="rounded-2xl bg-white border border-[#BAE6FD] shadow-xs overflow-hidden flex flex-col">
                      <div className="px-5 py-4 border-b border-[#BAE6FD] flex items-center justify-between bg-[#E0F2FE]/45">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
                            <Recycle className="w-4 h-4" />
                          </div>
                          <div>
                            <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0C4A6E]">
                              Riwayat Setoran Sampah
                            </h2>
                            <p className="text-[11px] text-[#0369A1]">Catatan pemasukan tabungan</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-white border border-[#BAE6FD] text-[11px] font-bold text-[#0284C7]">
                          {(tabunganData?.riwayat_setoran || []).length} transaksi
                        </span>
                      </div>

                      {tabunganData?.riwayat_setoran?.length ? (
                        <div className="divide-y divide-[#E0F2FE] max-h-[420px] overflow-y-auto">
                          {tabunganData.riwayat_setoran.map((s) => (
                            <div
                              key={s.id}
                              className="px-5 py-3.5 hover:bg-[#F0F9FF] transition-colors flex items-start justify-between gap-3"
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0 mt-0.5">
                                  <ArrowDownLeft className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <p className="text-xs font-extrabold text-[#0C4A6E] truncate">
                                    {s.no_nota}
                                  </p>
                                  <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                                    <span>{formatTanggal(s.tanggal)}</span>
                                    <span>•</span>
                                    <span className="font-bold text-[#0284C7]">{s.total_berat} kg</span>
                                  </p>
                                  {Array.isArray(s.items) && s.items.length > 0 && (
                                    <div className="flex flex-wrap gap-1 pt-0.5">
                                      {s.items.map((it) => (
                                        <span
                                          key={it.id}
                                          className="px-2 py-0.5 rounded-md bg-[#F0F9FF] border border-[#BAE6FD] text-[10px] font-semibold text-[#0369A1]"
                                        >
                                          {it.nama_item_snapshot} ({it.berat_qty} {it.satuan_snapshot})
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <span className="font-display text-sm font-extrabold text-[#0284C7] shrink-0">
                                +{formatRupiah(s.total_nominal_warga)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-10 text-center space-y-2">
                          <Recycle className="w-9 h-9 text-[#96AA9E] mx-auto" />
                          <p className="text-xs font-semibold text-[#577364]">
                            Belum ada riwayat setoran sampah.
                          </p>
                        </div>
                      )}
                  </div>
                </>
              )}
            </div>
          )}
        </main>

      {/* Desktop Floating Checkout Bar */}
      {activeTab === 'belanja' && cartItems.length > 0 && (
        <div className="hidden lg:block fixed bottom-5 right-6 z-40 w-[380px] no-print">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white px-4 py-3.5 shadow-[0_12px_30px_rgba(234,88,12,0.35)] flex items-center justify-between gap-3 transition-transform active:scale-[0.99]"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="w-9 h-9 rounded-xl bg-white text-[#EA580C] flex items-center justify-center font-extrabold text-sm">
                {cartItems.length}
              </div>
              <div>
                <p className="text-[11px] text-white/85 font-semibold">
                  {totalQty} item di keranjang
                </p>
                <p className="font-display text-sm font-extrabold">{formatRupiah(totalCart)}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#EC4899] text-white text-xs font-extrabold shadow-xs">
              <span>Pesan</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* Slide-over Cart & Checkout Modal */}
      {cartOpen && (
        <div className="fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-xs flex justify-end">
          <div className="bg-[#FFFDFB] w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 bg-white border-b border-[#FED7AA]/70 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FDF2F8] text-[#EC4899] border border-[#FBCFE8] flex items-center justify-center shrink-0">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-[#151719] leading-tight">
                    Keranjang Belanja
                  </h2>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {cartItems.length} produk • {totalQty} item dipilih
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-[#FDF2F8] hover:text-[#EC4899] flex items-center justify-center transition-colors"
                aria-label="Tutup keranjang"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {cartItems.length === 0 ? (
                  <div className="py-16 text-center space-y-3">
                    <div className="w-16 h-16 rounded-3xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center mx-auto">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-bold text-slate-700">
                      Keranjang masih kosong
                    </p>
                    <p className="text-xs text-slate-500">
                      Yuk pilih hasil panen segar dari Buruan Sae!
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2.5">
                      {cartItems.map(({ produk, qty, subtotal }) => {
                        const style = KATEGORI_STYLE[produk.kategori] || KATEGORI_STYLE.Sayuran;
                        const CatIcon = style.Icon;
                        return (
                          <div
                            key={produk.id}
                            className="p-3 rounded-2xl bg-white border border-slate-200/80 hover:border-[#FED7AA] shadow-2xs flex items-center gap-3 transition-colors"
                          >
                            {/* Thumbnail */}
                            <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${style.bg} flex items-center justify-center shrink-0 overflow-hidden`}>
                              {produk.gambar_url ? (
                                <SmoothImage
                                  src={produk.gambar_url}
                                  alt={produk.nama_produk}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <CatIcon className="w-6 h-6 text-[#EA580C]" />
                              )}
                            </div>

                            {/* Info */}
                            <div className="min-w-0 flex-1">
                              <p className="text-xs sm:text-sm font-extrabold text-[#151719] truncate">
                                {produk.nama_produk}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {formatRupiah(produk.harga_jual)} / {produk.satuan}
                              </p>
                              <p className="text-xs font-extrabold text-[#EA580C] mt-0.5 tabular-nums">
                                {formatRupiah(subtotal)}
                              </p>
                            </div>

                            {/* Stepper & Delete */}
                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => removeFromCart(produk.id)}
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                                title="Hapus"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              <div className="flex items-center gap-1 bg-[#FFF7ED] border border-[#FED7AA] rounded-full p-0.5">
                                <button
                                  type="button"
                                  onClick={() => adjustQty(produk.id, -1)}
                                  className="w-6 h-6 rounded-full bg-white text-[#EA580C] hover:bg-[#FFEDD5] flex items-center justify-center shadow-2xs transition-colors"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-6 text-center text-xs font-extrabold text-[#151719] tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  disabled={qty >= Number(produk.stok || 0)}
                                  onClick={() => adjustQty(produk.id, 1)}
                                  className="w-6 h-6 rounded-full bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center shadow-2xs transition-colors"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-200/80">
                      <div>
                        <label className="block text-xs font-bold text-[#151719] mb-1">
                          Rencana Ambil / Kirim (Opsional)
                        </label>
                        <input
                          type="date"
                          value={tanggalAmbil}
                          onChange={(e) => setTanggalAmbil(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-[#EC4899] focus:outline-none text-xs text-[#151719]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#151719] mb-1">
                          Catatan Pesanan (Opsional)
                        </label>
                        <textarea
                          rows={2}
                          value={catatanOrder}
                          onChange={(e) => setCatatanOrder(e.target.value)}
                          placeholder="Contoh: Diantar ke Blok A2 atau ambil sore"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-[#EC4899] focus:outline-none text-xs text-[#151719]"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {cartItems.length > 0 && (
                <div className="p-4 sm:p-5 border-t border-slate-200/80 bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.04)] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-500 block">Total Estimasi</span>
                      <span className="text-[11px] font-semibold text-slate-400">{totalQty} item</span>
                    </div>
                    <span className="font-display text-xl font-extrabold text-[#EA580C] tabular-nums">
                      {formatRupiah(totalCart)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="w-full py-3.5 rounded-2xl bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-50 text-white text-sm font-extrabold shadow-[0_6px_18px_rgba(236,72,153,0.35)] transition-colors"
                  >
                    {submittingOrder ? 'Mengirim Pesanan...' : 'Pesan Sekarang'}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Modal Pembayaran QRIS / Bayar Nanti Cash */}
      {qrisModalOpen && (
        <div className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl border border-[#E2E6D8] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6D8] flex items-center justify-between bg-[#FAF7E8]">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-[#0F4C36]" />
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                  Pembayaran Pesanan
                </h2>
              </div>
              <button
                type="button"
                disabled={submittingOrder}
                onClick={() => {
                  setQrisModalOpen(false);
                  setCartOpen(true);
                }}
                className="p-1.5 rounded-full text-slate-400 hover:bg-white hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-2xl bg-[#EBF5D6] border border-[#A3D929] p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-[#436152]">Total Tagihan ({totalQty} item)</p>
                  <p className="font-display text-xl font-extrabold text-[#0F4C36]">
                    {formatRupiah(totalCart)}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white text-[#0F4C36] text-[10px] font-extrabold">
                  Scan QRIS
                </span>
              </div>

              {/* Gambar QRIS */}
              <div className="rounded-2xl border border-[#E2E6D8] bg-[#FAF7E8] p-4 flex flex-col items-center justify-center text-center">
                {!qrisImgError ? (
                  <img
                    src="/qris.png"
                    alt="QRIS SakuBumi"
                    onError={() => setQrisImgError(true)}
                    className="w-56 h-56 object-contain rounded-xl bg-white p-2 border border-[#E2E6D8] shadow-2xs"
                  />
                ) : (
                  <div className="w-56 h-56 rounded-xl bg-white border-2 border-dashed border-[#D6DFC8] flex flex-col items-center justify-center p-4 space-y-2">
                    <QrCode className="w-14 h-14 text-[#0F4C36]/40" />
                    <p className="text-xs font-extrabold text-[#0F4C36]">QRIS SakuBumi</p>
                    <p className="text-[11px] text-[#577364]">
                      Simpan gambar QRIS di <code className="font-bold">frontend/public/qris.png</code>
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (qrisImgError) {
                      toast.info('Gambar QRIS belum tersedia di frontend/public/qris.png.');
                      return;
                    }
                    const link = document.createElement('a');
                    link.href = '/qris.png';
                    link.download = 'QRIS-SakuBumi.png';
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    toast.success('Mengunduh gambar QRIS...');
                  }}
                  className="mt-3 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#EBF5D6] border border-[#D6DFC8] text-xs font-extrabold text-[#0F4C36] shadow-2xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#F06418]" />
                  <span>Unduh QRIS</span>
                </button>

                <p className="text-[11px] text-[#577364] mt-2.5">
                  Scan QRIS di atas untuk langsung lunas, atau pilih bayar cash nanti saat ambil/antar.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={submittingOrder}
                  onClick={() => confirmOrderPayment('QRIS')}
                  className="w-full py-3 rounded-2xl bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white text-sm font-extrabold shadow-sm transition-colors inline-flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#A3D929]" />
                  <span>{submittingOrder ? 'Memproses...' : 'Sudah Bayar QRIS (Lunas)'}</span>
                </button>

                <button
                  type="button"
                  disabled={submittingOrder}
                  onClick={() => confirmOrderPayment('CASH')}
                  className="w-full py-3 rounded-2xl bg-[#FAF7E8] hover:bg-[#EBF5D6] border border-[#D6DFC8] disabled:opacity-50 text-[#0F4C36] text-sm font-extrabold transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Banknote className="w-4 h-4 text-[#F06418]" />
                  <span>{submittingOrder ? 'Memproses...' : 'Bayar Nanti (Cash Aja)'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sheet Menu Warga (Mobile & Tablet, menggantikan Sidebar) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden flex flex-col justify-end no-print">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 bg-[#FAF7E8] rounded-t-3xl border-t border-[#D6DFC8] p-4 space-y-4 shadow-2xl">
            <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#A3D929] text-[#0F4C36] font-extrabold text-sm flex items-center justify-center">
                  {initial}
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#0F4C36]">{user?.nama}</p>
                  <p className="text-[11px] font-semibold text-[#577364]">
                    {warga?.kode_warga || user?.email || 'Warga Bumi Hade'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-full bg-[#FAF7E8] text-[#436152]"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4 grid grid-cols-4 gap-2.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border text-center transition-all ${
                      isActive
                        ? 'bg-[#EBF5D6] border-[#A3D929] text-[#0F4C36]'
                        : 'bg-[#FAF7E8]/60 border-transparent text-[#151719]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E6D8] text-[#0F4C36] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold leading-tight">{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setCartOpen(true);
                }}
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl bg-[#FAF7E8]/60 text-[#151719] text-center"
              >
                <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 text-[#F06418] flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold leading-tight">Keranjang</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-extrabold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Pink Keranjang Button (Mobile) */}
      {!mobileOpen && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 lg:hidden no-print">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Buka Keranjang"
            className="relative w-14 h-14 rounded-full bg-[#EC4899] hover:bg-[#DB2777] text-white ring-4 ring-white shadow-[0_8px_24px_rgba(236,72,153,0.45)] flex items-center justify-center transition-transform active:scale-95"
          >
            <ShoppingCart className="w-6 h-6" />
            {cartItems.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-white text-[#DB2777] text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                {cartItems.length}
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
