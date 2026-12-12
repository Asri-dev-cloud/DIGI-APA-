import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Apple,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Cookie,
  Download,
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
import FilterDropdown from '../components/FilterDropdown';
import BarcodeStruk from '../components/BarcodeStruk';
import SmoothImage from '../components/SmoothImage';
import patternGinkgoHijau from '../assets/pattern-ginkgo-hijau.jpg';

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

  const [tarikModalOpen, setTarikModalOpen] = useState(false);
  const [tarikForm, setTarikForm] = useState({ nominal: '', metode: 'Tunai', keterangan: '' });
  const [submittingTarik, setSubmittingTarik] = useState(false);
  const [tarikBukti, setTarikBukti] = useState(null);

  const buildTarikWaUrl = (bukti) => {
    if (!bukti) return '';
    const msg = [
      `💚 *KONFIRMASI PENARIKAN TABUNGAN*`,
      `_Bank Sampah Bumi Hade RW 11 — SakuBumi_`,
      ``,
      `Halo Admin Bumi Hade RW 11 👋`,
      `Saya *${warga?.nama_warga || user?.nama}* (${warga?.kode_warga || '-'}) telah melakukan penarikan dana tabungan Bank Sampah dengan rincian:`,
      ``,
      `🧾 No. Penarikan: *${bukti.no_penarikan}*`,
      `📅 Tanggal: ${formatTanggal(bukti.tanggal)}`,
      `💳 Metode: ${bukti.metode}`,
      `💵 Nominal Ditarik: *${formatRupiah(bukti.nominal_tarik)}*`,
      `💰 Saldo Akhir Sekarang: *${formatRupiah(bukti.saldo_warga_terbaru)}*`,
      ``,
      `Mohon bantuannya untuk dicek pada *Log Transaksi Keluar (Kas Keluar)* di sistem ya. Jika diperlukan, saya siap kirimkan screenshot bukti penarikan ini. Terima kasih banyak! 🙏😊`,
    ].join('\n');
    return buildWhatsAppUrl('6281332149668', msg);
  };

  const handleTarikDana = async (e) => {
    e.preventDefault();
    if (submittingTarik) return;
    const nominalNum = Number(tarikForm.nominal);
    if (!nominalNum || nominalNum <= 0) {
      toast.error('Masukkan nominal penarikan yang valid.');
      return;
    }
    setSubmittingTarik(true);
    try {
      const { data } = await api.post('/warga-portal/tarik-dana', {
        nominal: nominalNum,
        metode: tarikForm.metode,
        keterangan: tarikForm.keterangan,
      });
      toast.success(data?.message || 'Penarikan dana berhasil!');
      setTarikModalOpen(false);
      setTarikForm({ nominal: '', metode: 'Tunai', keterangan: '' });
      if (data?.data) {
        setTarikBukti(data.data);
      }
      await fetchTabungan();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal memproses penarikan dana.'));
    } finally {
      setSubmittingTarik(false);
    }
  };

  const [pesananList, setPesananList] = useState([]);
  const [loadingPesanan, setLoadingPesanan] = useState(true);
  const [openStrukIds, setOpenStrukIds] = useState({});

  const toggleStruk = (orderId) => {
    setOpenStrukIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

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

  const navItems = [
    { id: 'belanja', label: 'Belanja Mart', icon: ShoppingBag },
    { id: 'pesanan', label: 'Riwayat Pesanan', icon: ClipboardList, badge: pesananList.length },
    { id: 'tabungan', label: 'Tabungan Saya', icon: Wallet },
  ];

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E6D8] text-[#151719]">
      {/* Brand (matching KerangkaAplikasi) */}
      <div className="relative px-4 py-6 border-b border-[#EEF1E6] flex flex-col items-center text-center">
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden absolute top-3 right-3 p-1.5 rounded-lg text-[#436152] hover:bg-[#FAF7E8]"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>

        <img src="/bh%201.png" alt="SakuBumi" className="w-20 h-20 object-contain shrink-0" />
        <p className="mt-2.5 font-display font-extrabold text-lg tracking-tight text-[#0F4C36] leading-tight">
          Saku<span className="text-[#F06418]">Bumi</span>
        </p>
        <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-widest text-[#577364]">
          Bumi Hade RW 11
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
        <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Portal Warga
        </p>

        <div className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] transition-all ${isActive
                  ? 'bg-[#A3D929] text-[#0F4C36] font-bold shadow-xs'
                  : 'text-[#436152] font-semibold hover:bg-[#FAF7E8] hover:text-[#0F4C36]'
                  }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isActive ? 'bg-[#0F4C36] text-white' : 'bg-[#EBF5D6] text-[#0F4C36]'
                      }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="px-3 pt-3 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Akses Cepat
        </p>

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setCartOpen(true);
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] text-[#436152] font-semibold hover:bg-[#FAF7E8] hover:text-[#0F4C36] transition-all"
          >
            <span className="flex items-center gap-3 min-w-0">
              <ShoppingCart className="w-4 h-4 shrink-0" />
              <span className="truncate">Keranjang Belanja</span>
            </span>
            {cartItems.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#F06418] text-white text-[10px] font-extrabold">
                {cartItems.length}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* User Profile & Logout (matching KerangkaAplikasi) */}
      <div className="p-3 border-t border-[#EEF1E6] space-y-2">
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF7E8] border border-[#E2E6D8]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#A3D929] text-[#0F4C36] font-extrabold text-xs flex items-center justify-center shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0F4C36] truncate">{user?.nama}</p>
              <p className="text-[10px] text-[#436152] truncate">
                {warga?.kode_warga ? warga.kode_warga : user?.username ? `@${user.username}` : user?.email}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#EBF5D6] text-[#0F4C36] text-[10px] font-bold shrink-0">
            Warga
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-[#E2E6D8] hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-bold text-[#436152] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF7E8] text-[#151719]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Topbar (matching KerangkaAplikasi) */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#E2E6D8] px-4 py-3 flex items-center justify-between no-print">
          <div className="flex items-center gap-2.5">
            <img src="/bh%201.png" alt="SakuBumi" className="w-8 h-8 object-contain shrink-0" />
            <div>
              <p className="font-extrabold text-sm text-[#0F4C36]">
                Saku<span className="text-[#F06418]">Bumi</span>
              </p>
              <p className="text-[11px] text-[#436152]">{user?.nama}</p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#A3D929] text-[#0F4C36]">
            Warga
          </span>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 max-w-7xl w-full mx-auto space-y-5">
          {/* TAB 1: BELANJA MART */}
          {activeTab === 'belanja' && (
            <div className="space-y-5">
              {/* Hero Banner with Ginkgo Pattern (matching HalamanPosProduk & Dashboard) */}
              <div className="rounded-3xl bg-[#A3D929] text-[#0F4C36] p-5 sm:p-6 shadow-sm relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                  style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
                />

                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="space-y-1">
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F4C36]">
                      Belanja Hasil Kebun &amp; UMKM Warga
                    </h1>
                    <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
                      Pilih produk segar ke keranjang, klik pesan, dan pesanan Anda langsung tercatat untuk disiapkan pengurus.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => selectTab('pesanan')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/85 hover:bg-white text-[#0F4C36] text-xs font-extrabold shadow-xs transition-colors"
                    >
                      <ClipboardList className="w-4 h-4 text-[#0F4C36]" />
                      <span>Pesanan ({pesananList.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Keranjang ({cartItems.length})</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Search & Pink FilterDropdown (matching HalamanPosProduk) */}
              <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#577364] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchProduk}
                      onChange={(e) => setSearchProduk(e.target.value)}
                      placeholder="Cari nama produk atau kode PRD..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-sm text-[#0F4C36] placeholder:text-[#789284] focus:outline-none focus:border-[#0F4C36]"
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
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                  {filterKategori === 'Semua' ? 'Semua Produk Panen' : `Kategori ${filterKategori}`}
                </h2>
                <span className="text-xs font-bold text-[#577364]">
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

                            {/* Sold Out Overlay or GrabMart Floating '+' / Stepper */}
                            {isHabis && qtyInCart === 0 ? (
                              <div className="absolute inset-0 bg-slate-900/20 flex items-center justify-center">
                                <span className="px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold shadow-md">
                                  Stok Habis
                                </span>
                              </div>
                            ) : qtyInCart === 0 ? (
                              <button
                                type="button"
                                onClick={() => adjustQty(p.id, 1)}
                                aria-label={`Tambah ${p.nama_produk}`}
                                className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#0F4C36] hover:bg-[#146346] active:scale-95 text-white shadow-lg flex items-center justify-center transition-all"
                              >
                                <Plus className="w-4 h-4" strokeWidth={2.75} />
                              </button>
                            ) : (
                              <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 bg-[#0F4C36] text-white rounded-full p-1 shadow-lg">
                                <button
                                  type="button"
                                  onClick={() => adjustQty(p.id, -1)}
                                  className="w-7 h-7 rounded-full bg-white text-[#0F4C36] flex items-center justify-center hover:bg-[#FAF7E8] transition-colors"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-1.5 text-xs font-extrabold min-w-[20px] text-center">
                                  {qtyInCart}
                                </span>
                                <button
                                  type="button"
                                  disabled={qtyInCart >= stokNum}
                                  onClick={() => adjustQty(p.id, 1)}
                                  className="w-7 h-7 rounded-full bg-[#A3D929] disabled:opacity-40 disabled:cursor-not-allowed text-[#0F4C36] flex items-center justify-center hover:bg-[#b5e643] transition-colors"
                                >
                                  <Plus className="w-3.5 h-3.5" strokeWidth={2.75} />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Card Info (Price-first GrabMart hierarchy) */}
                          <div className="p-3 sm:p-3.5 space-y-1.5">
                            <p className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36] leading-tight">
                              {formatRupiah(p.harga_jual)}
                              <span className="text-[11px] font-semibold text-[#577364]"> / {p.satuan}</span>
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
              <div className="rounded-3xl bg-[#A3D929] text-[#0F4C36] p-5 sm:p-6 shadow-sm relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                  style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
                />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F4C36]">
                      Riwayat Pesanan Saya
                    </h1>
                    <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85">
                      Pesanan Anda langsung masuk ke daftar Pencatatan Pesanan pengurus.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab('belanja')}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Belanja Lagi</span>
                  </button>
                </div>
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
                    className="px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold transition-colors"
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
                        className="rounded-2xl bg-white border border-[#E2E6D8] shadow-xs overflow-hidden transition-all"
                      >
                        {/* Ringkasan Pesanan (Tanggal, Bulan, Tahun + Tombol Lihat/Tutup Struk) */}
                        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-11 h-11 rounded-2xl bg-[#EBF5D6] text-[#0F4C36] flex items-center justify-center shrink-0">
                              <Calendar className="w-5 h-5" />
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-sm sm:text-base font-extrabold text-[#0F4C36]">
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

                              <p className="text-xs text-[#577364] font-medium">
                                <span className="font-bold text-[#0F4C36]">{order.no_pesanan}</span>
                                {' • '}
                                {itemCount} item
                                {order.tanggal_ambil_kirim
                                  ? ` • Ambil/Kirim: ${formatTanggal(order.tanggal_ambil_kirim)}`
                                  : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F1F3EA]">
                            <div className="text-left sm:text-right">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-[#577364]">
                                Total
                              </p>
                              <p className="font-display text-base sm:text-lg font-extrabold text-[#F06418]">
                                {formatRupiah(order.total_nominal)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleStruk(order.id)}
                              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold transition-all shrink-0 ${isStrukOpen
                                ? 'bg-[#FAF7E8] hover:bg-[#EBF5D6] text-[#0F4C36] border border-[#D6DFC8]'
                                : 'bg-[#0F4C36] hover:bg-[#146346] text-white shadow-xs'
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
                                    Struk Resmi Buruan Hade • SakuBumi RW 11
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
                  {/* Top Summary Grid (matching Dashboard layout) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    {/* Left: Digital Savings Card */}
                    <div className="lg:col-span-7 rounded-3xl bg-[#A3D929] text-[#0F4C36] p-6 sm:p-7 shadow-sm relative overflow-hidden flex flex-col justify-between">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                        style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
                      />

                      <div className="relative z-10 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C36]/80">
                            Saldo Bank Sampah Aktif
                          </p>
                          <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mt-1 text-[#0F4C36]">
                            {formatRupiah(warga?.saldo_bank_sampah)}
                          </p>
                        </div>

                        {warga?.kode_warga && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F4C36] text-[#A3D929] text-xs font-extrabold shadow-2xs shrink-0">
                            <Wallet className="w-3.5 h-3.5" />
                            <span>{warga.kode_warga}</span>
                          </span>
                        )}
                      </div>

                      <div className="relative z-10 mt-6 pt-4 border-t border-[#0F4C36]/15 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C36]/70">
                            Pemilik Rekening
                          </p>
                          <p className="text-sm font-extrabold text-[#0F4C36]">
                            {warga?.nama_warga || user?.nama}
                          </p>
                          {warga?.alamat_blok && (
                            <p className="text-xs font-semibold text-[#0F4C36]/75">{warga.alamat_blok}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 text-[#0F4C36] text-[11px] font-extrabold">
                            <span className="w-2 h-2 rounded-full bg-emerald-600" />
                            <span>Rekening Aktif</span>
                          </span>
                          <button
                            type="button"
                            disabled={!warga || Number(warga.saldo_bank_sampah || 0) <= 0}
                            onClick={() => {
                              setTarikForm({
                                nominal: String(warga?.saldo_bank_sampah || ''),
                                metode: 'Tunai',
                                keterangan: '',
                              });
                              setTarikModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-extrabold shadow-sm transition-colors"
                          >
                            <Banknote className="w-3.5 h-3.5 text-[#A3D929]" />
                            <span>Tarik Dana</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right: 3 Clean Open KPI Rows (Divider Lines Only) */}
                    <div className="lg:col-span-5 flex flex-col justify-center divide-y divide-[#D6DFC8] px-1">
                      <div className="py-3.5 first:pt-1 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center shrink-0">
                            <ArrowDownLeft className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-[#577364]">Total Pemasukan</p>
                            <p className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                              {formatRupiah(
                                (tabunganData?.riwayat_setoran || []).reduce(
                                  (sum, s) => sum + Number(s.total_nominal_warga || 0),
                                  0
                                )
                              )}
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-emerald-100/70 text-emerald-700 text-[10px] font-extrabold">
                          Setoran
                        </span>
                      </div>

                      <div className="py-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-orange-100/70 text-[#F06418] flex items-center justify-center shrink-0">
                            <ArrowUpRight className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-[#577364]">Total Penarikan</p>
                            <p className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                              {formatRupiah(
                                (tabunganData?.riwayat_penarikan || []).reduce(
                                  (sum, p) => sum + Number(p.nominal || 0),
                                  0
                                )
                              )}
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-orange-100/70 text-[#F06418] text-[10px] font-extrabold">
                          Cair
                        </span>
                      </div>

                      <div className="py-3.5 last:pb-1 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#EBF5D6] text-[#0F4C36] flex items-center justify-center shrink-0">
                            <Scale className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-[#577364]">Sampah Terkumpul</p>
                            <p className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                              {warga?.total_berat_disetor || 0} kg
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#EBF5D6] text-[#0F4C36] text-[10px] font-extrabold">
                          {warga?.jumlah_setoran || 0}x setor
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Infografis Alur Penarikan Dana (Pink Theme, Open Connected Stepper) */}
                  <div className="rounded-3xl bg-gradient-to-br from-white via-pink-50/35 to-rose-50/50 border border-pink-200 shadow-xs overflow-hidden">
                    <div className="relative px-5 py-4 sm:px-6 bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white flex flex-wrap items-center justify-between gap-2 overflow-hidden">
                      {/* Decorative SVG Wave & Dot Pattern */}
                      <svg
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <defs>
                          <pattern id="pinkHeaderPattern" width="32" height="32" patternUnits="userSpaceOnUse">
                            <circle cx="6" cy="6" r="1.5" fill="white" />
                            <circle cx="22" cy="22" r="1.5" fill="white" />
                            <path d="M0 16 Q8 8 16 16 T32 16" fill="none" stroke="white" strokeWidth="1.2" />
                          </pattern>
                        </defs>
                        <rect width="100%" height="100%" fill="url(#pinkHeaderPattern)" />
                      </svg>

                      <div className="relative z-10 flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs text-white flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div>
                          <h2 className="font-display text-sm sm:text-base font-extrabold text-white">
                            Panduan Alur Penarikan Dana
                          </h2>
                          <p className="text-[11px] text-white/90">
                            Baca panduan singkat ini sebelum melakukan penarikan tabungan Bank Sampah.
                          </p>
                        </div>
                      </div>
                      <span className="relative z-10 px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-white text-[10px] font-extrabold border border-white/25">
                        3 Langkah Mudah
                      </span>
                    </div>

                    <div className="px-5 py-6 sm:px-8">
                      <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Desktop Dashed Connector Line */}
                        <div
                          aria-hidden="true"
                          className="hidden md:block absolute top-7 left-[17%] right-[17%] border-t-2 border-dashed border-pink-300 z-0"
                        />

                        {/* Langkah 1 */}
                        <div className="relative z-10 flex flex-col items-center text-center px-2">
                          <div className="relative mb-3">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 text-white flex items-center justify-center shadow-sm ring-4 ring-white">
                              <Calendar className="w-6 h-6" />
                            </div>
                            <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-pink-100 text-pink-900 text-[11px] font-extrabold flex items-center justify-center border-2 border-white shadow-2xs">
                              1
                            </span>
                          </div>
                          <h3 className="font-display text-sm font-extrabold text-pink-950">
                            Cek Jadwal Pencairan
                          </h3>
                          <p className="text-[11px] text-pink-900/75 mt-1.5 leading-relaxed">
                            Lakukan penarikan sesuai masa pencairan yang diumumkan di pemberitahuan <strong>Bumi Hade RW 11</strong>.
                          </p>
                        </div>

                        {/* Langkah 2 */}
                        <div className="relative z-10 flex flex-col items-center text-center px-2">
                          <div className="relative mb-3">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm ring-4 ring-white">
                              <Banknote className="w-6 h-6" />
                            </div>
                            <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-pink-100 text-pink-900 text-[11px] font-extrabold flex items-center justify-center border-2 border-white shadow-2xs">
                              2
                            </span>
                          </div>
                          <h3 className="font-display text-sm font-extrabold text-pink-950">
                            Tarik Nominal Sesuai Kebutuhan
                          </h3>
                          <p className="text-[11px] text-pink-900/75 mt-1.5 leading-relaxed">
                            Klik <strong>Tarik Dana</strong>, masukkan nominal yang diinginkan (maks. saldo aktif), lalu pilih <strong>Tunai</strong> atau <strong>Transfer</strong>.
                          </p>
                        </div>

                        {/* Langkah 3 */}
                        <div className="relative z-10 flex flex-col items-center text-center px-2">
                          <div className="relative mb-3">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-600 to-rose-600 text-white flex items-center justify-center shadow-sm ring-4 ring-white">
                              <MessageCircle className="w-6 h-6" />
                            </div>
                            <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-pink-100 text-pink-900 text-[11px] font-extrabold flex items-center justify-center border-2 border-white shadow-2xs">
                              3
                            </span>
                          </div>
                          <h3 className="font-display text-sm font-extrabold text-pink-950">
                            Konfirmasi ke Admin via WA
                          </h3>
                          <p className="text-[11px] text-pink-900/75 mt-1.5 leading-relaxed">
                            Kirim konfirmasi WA agar Admin cek <strong>Log Transaksi Keluar</strong> (siapkan screenshot bukti agar saldo akhir sinkron).
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2-Column Transaction Ledger */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Riwayat Setoran Sampah */}
                    <div className="rounded-2xl bg-white border border-[#E2E6D8] shadow-xs overflow-hidden flex flex-col">
                      <div className="px-5 py-4 border-b border-[#E2E6D8] flex items-center justify-between bg-[#FAF7E8]/60">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                            <Recycle className="w-4 h-4" />
                          </div>
                          <div>
                            <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0F4C36]">
                              Riwayat Setoran Sampah
                            </h2>
                            <p className="text-[11px] text-[#577364]">Catatan pemasukan tabungan</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-white border border-[#E2E6D8] text-[11px] font-bold text-[#0F4C36]">
                          {(tabunganData?.riwayat_setoran || []).length} transaksi
                        </span>
                      </div>

                      {tabunganData?.riwayat_setoran?.length ? (
                        <div className="divide-y divide-[#F1F3EA] max-h-[420px] overflow-y-auto">
                          {tabunganData.riwayat_setoran.map((s) => (
                            <div
                              key={s.id}
                              className="px-5 py-3.5 hover:bg-[#FAF7E8]/60 transition-colors flex items-start justify-between gap-3"
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                                  <ArrowDownLeft className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <p className="text-xs font-extrabold text-[#0F4C36] truncate">
                                    {s.no_nota}
                                  </p>
                                  <p className="text-[11px] text-[#577364] flex items-center gap-1.5">
                                    <span>{formatTanggal(s.tanggal)}</span>
                                    <span>•</span>
                                    <span className="font-bold text-[#0F4C36]">{s.total_berat} kg</span>
                                  </p>
                                  {Array.isArray(s.items) && s.items.length > 0 && (
                                    <div className="flex flex-wrap gap-1 pt-0.5">
                                      {s.items.map((it) => (
                                        <span
                                          key={it.id}
                                          className="px-2 py-0.5 rounded-md bg-[#FAF7E8] border border-[#E2E6D8] text-[10px] font-semibold text-[#436152]"
                                        >
                                          {it.nama_item_snapshot} ({it.berat_qty} {it.satuan_snapshot})
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <span className="font-display text-sm font-extrabold text-emerald-700 shrink-0">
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

                    {/* Riwayat Penarikan Saldo */}
                    <div className="rounded-2xl bg-white border border-[#E2E6D8] shadow-xs overflow-hidden flex flex-col">
                      <div className="px-5 py-4 border-b border-[#E2E6D8] flex items-center justify-between bg-[#FAF7E8]/60">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#F06418] flex items-center justify-center">
                            <Banknote className="w-4 h-4" />
                          </div>
                          <div>
                            <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0F4C36]">
                              Riwayat Penarikan Saldo
                            </h2>
                            <p className="text-[11px] text-[#577364]">Catatan pencairan tabungan</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-white border border-[#E2E6D8] text-[11px] font-bold text-[#0F4C36]">
                          {(tabunganData?.riwayat_penarikan || []).length} transaksi
                        </span>
                      </div>

                      {tabunganData?.riwayat_penarikan?.length ? (
                        <div className="divide-y divide-[#F1F3EA] max-h-[420px] overflow-y-auto">
                          {tabunganData.riwayat_penarikan.map((p) => (
                            <div
                              key={p.id}
                              className="px-5 py-3.5 hover:bg-[#FAF7E8]/60 transition-colors flex items-start justify-between gap-3"
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-orange-50 text-[#F06418] flex items-center justify-center shrink-0 mt-0.5">
                                  <ArrowUpRight className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2">
                                    <p className="text-xs font-extrabold text-[#0F4C36] truncate">
                                      {p.no_penarikan}
                                    </p>
                                    <span className="px-2 py-0.5 rounded-full bg-[#FAF7E8] border border-[#E2E6D8] text-[10px] font-bold text-[#436152]">
                                      {p.metode}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#577364]">
                                    {formatTanggal(p.tanggal)}
                                    {p.keterangan ? ` • ${p.keterangan}` : ''}
                                  </p>
                                </div>
                              </div>

                              <span className="font-display text-sm font-extrabold text-[#F06418] shrink-0">
                                -{formatRupiah(p.nominal)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-10 text-center space-y-2">
                          <Wallet className="w-9 h-9 text-[#96AA9E] mx-auto" />
                          <p className="text-xs font-semibold text-[#577364]">
                            Belum ada riwayat penarikan saldo.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Desktop Floating Checkout Bar */}
      {activeTab === 'belanja' && cartItems.length > 0 && (
        <div className="hidden lg:block fixed bottom-5 right-6 z-40 w-[380px] no-print">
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
        <div className="fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-xs flex justify-end">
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
                          className="p-3 rounded-2xl bg-[#FAF7E8] border border-[#E2E6D8] flex items-center justify-between gap-3"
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
                              disabled={qty >= Number(produk.stok || 0)}
                              onClick={() => adjustQty(produk.id, 1)}
                              className="w-7 h-7 rounded-lg bg-[#0F4C36] disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center"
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

      {/* Modal Tarik Dana Tabungan */}
      {tarikModalOpen && (
        <div className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl border border-[#E2E6D8] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6D8] flex items-center justify-between bg-[#FAF7E8]">
              <div className="flex items-center gap-2">
                <Banknote className="w-5 h-5 text-[#0F4C36]" />
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36]">
                  Tarik Dana Tabungan
                </h2>
              </div>
              <button
                type="button"
                disabled={submittingTarik}
                onClick={() => setTarikModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-white hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTarikDana} className="p-5 space-y-4">
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[11px] font-semibold text-amber-900">
                Penarikan dana dilakukan sesuai jadwal/masa pencairan yang diumumkan di pemberitahuan Bumi Hade RW 11.
              </div>

              <div className="rounded-2xl bg-[#EBF5D6] border border-[#A3D929] p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-[#436152]">Saldo Tersedia</p>
                  <p className="font-display text-xl font-extrabold text-[#0F4C36]">
                    {formatRupiah(warga?.saldo_bank_sampah)}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white text-[#0F4C36] text-[10px] font-extrabold">
                  {warga?.kode_warga}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
                  Nominal Penarikan (Rp)
                </label>
                <input
                  type="number"
                  min={1}
                  max={Number(warga?.saldo_bank_sampah || 0)}
                  required
                  value={tarikForm.nominal}
                  onChange={(e) => setTarikForm({ ...tarikForm, nominal: e.target.value })}
                  placeholder="Masukkan nominal yang ingin ditarik"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7E8] border border-[#D6DFC8] text-sm font-extrabold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[10000, 20000, 50000]
                    .filter((amt) => amt <= Number(warga?.saldo_bank_sampah || 0))
                    .map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setTarikForm({ ...tarikForm, nominal: String(amt) })}
                        className="px-2.5 py-1 rounded-full bg-[#FAF7E8] hover:bg-[#EBF5D6] border border-[#D6DFC8] text-[11px] font-bold text-[#0F4C36]"
                      >
                        {formatRupiah(amt)}
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() =>
                      setTarikForm({ ...tarikForm, nominal: String(warga?.saldo_bank_sampah || 0) })
                    }
                    className="px-2.5 py-1 rounded-full bg-[#EBF5D6] hover:bg-[#dff0bd] border border-[#A3D929] text-[11px] font-extrabold text-[#0F4C36]"
                  >
                    Tarik Semua
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
                  Metode Pencairan
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Tunai', 'Transfer'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTarikForm({ ...tarikForm, metode: m })}
                      className={`py-2.5 rounded-xl text-xs font-extrabold border transition-all ${tarikForm.metode === m
                        ? 'bg-[#0F4C36] text-white border-[#0F4C36] shadow-xs'
                        : 'bg-[#FAF7E8] text-[#436152] border-[#D6DFC8] hover:bg-[#EBF5D6]'
                        }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
                  Catatan / Info Rekening (Opsional)
                </label>
                <input
                  type="text"
                  value={tarikForm.keterangan}
                  onChange={(e) => setTarikForm({ ...tarikForm, keterangan: e.target.value })}
                  placeholder={
                    tarikForm.metode === 'Transfer'
                      ? 'Contoh: BCA / DANA 0812xxx a.n. Asri'
                      : 'Contoh: Ambil tunai di pos RW'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingTarik}
                className="w-full py-3 rounded-2xl bg-[#F06418] hover:bg-[#D9530D] disabled:opacity-50 text-white text-sm font-extrabold shadow-md transition-colors"
              >
                {submittingTarik ? 'Memproses Penarikan...' : 'Konfirmasi Tarik Dana'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Bukti Penarikan & Konfirmasi ke Admin */}
      {tarikBukti && (
        <div className="fixed inset-0 z-[85] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl border border-[#E2E6D8] shadow-2xl overflow-hidden">
            <div className="p-6 text-center space-y-2 border-b border-dashed border-[#E2E6D8]">
              <img src="/bh%202.png" alt="SakuBumi" className="w-12 h-12 object-contain mx-auto" />
              <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
                Penarikan Dana Berhasil
              </h2>
              <p className="text-xs text-[#577364]">
                Bukti transaksi sinkron dengan Log Transaksi Keluar Admin
              </p>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-2xl bg-[#FAF7E8] border border-[#E2E6D8] p-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#577364]">No. Penarikan</span>
                  <span className="font-mono font-extrabold text-[#0F4C36]">{tarikBukti.no_penarikan}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#577364]">Warga</span>
                  <span className="font-bold text-[#0F4C36]">
                    {warga?.nama_warga || user?.nama} ({warga?.kode_warga})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#577364]">Tanggal &amp; Metode</span>
                  <span className="font-bold text-[#0F4C36]">
                    {formatTanggal(tarikBukti.tanggal)} • {tarikBukti.metode}
                  </span>
                </div>
                <div className="pt-2 border-t border-dashed border-[#D6DFC8] flex justify-between items-center">
                  <span className="font-bold text-[#436152]">Nominal Ditarik</span>
                  <span className="font-display text-lg font-extrabold text-[#F06418]">
                    {formatRupiah(tarikBukti.nominal_tarik)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#577364]">Saldo Sebelum</span>
                  <span className="font-semibold text-[#436152]">
                    {formatRupiah(tarikBukti.saldo_sebelum)}
                  </span>
                </div>
                <div className="flex justify-between items-center bg-[#EBF5D6] px-3 py-2 rounded-xl">
                  <span className="font-extrabold text-[#0F4C36]">Saldo Akhir Sekarang</span>
                  <span className="font-display text-sm font-extrabold text-emerald-700">
                    {formatRupiah(tarikBukti.saldo_warga_terbaru)}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-[#577364] text-center leading-relaxed">
                Silakan <strong>screenshot bukti ini</strong> jika Admin meminta, lalu konfirmasi ke Admin agar Admin dapat memeriksa <strong>Log Transaksi Keluar</strong>.
              </p>

              <div className="space-y-2">
                <a
                  href={buildTarikWaUrl(tarikBukti)}
                  target={isMobileDevice() ? undefined : '_blank'}
                  rel={isMobileDevice() ? undefined : 'noopener noreferrer'}
                  className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-md transition-colors inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Konfirmasi ke Admin via WA</span>
                </a>
                <button
                  type="button"
                  onClick={() => setTarikBukti(null)}
                  className="w-full py-2.5 rounded-2xl bg-[#FAF7E8] hover:bg-[#EBF5D6] border border-[#D6DFC8] text-xs font-extrabold text-[#0F4C36] transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Center-Action Bottom Navigation (matching KerangkaAplikasi) */}
      {!mobileOpen && (
        <nav
          aria-label="Navigasi cepat warga"
          className="fixed bottom-3 inset-x-3 z-50 lg:hidden no-print"
        >
          <div className="relative bg-white/95 backdrop-blur-md border border-[#D6DFC8] rounded-[24px] shadow-[0_12px_32px_-6px_rgba(15,76,54,0.22)] h-16 px-1 grid grid-cols-5 items-center">
            {/* 1. Belanja */}
            <button
              type="button"
              onClick={() => selectTab('belanja')}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${activeTab === 'belanja' ? 'text-[#F06418]' : 'text-[#436152]'
                }`}
            >
              <ShoppingBag className="w-5 h-5" />
              <span>Belanja</span>
            </button>

            {/* 2. Pesanan */}
            <button
              type="button"
              onClick={() => selectTab('pesanan')}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${activeTab === 'pesanan' ? 'text-[#F06418]' : 'text-[#436152]'
                }`}
            >
              <ClipboardList className="w-5 h-5" />
              <span>Pesanan</span>
            </button>

            {/* 3. Center Cart Action */}
            <div className="flex flex-col items-center justify-center -mt-7">
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label="Buka Keranjang Belanja"
                className="relative w-14 h-14 rounded-full bg-[#F06418] flex items-center justify-center text-white shadow-[0_8px_20px_rgba(240,100,24,0.45)] ring-4 ring-[#FAF7E8] transition-transform active:scale-95"
              >
                <ShoppingCart className="w-6 h-6" strokeWidth={2.5} />
                {cartItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-[#0F4C36] text-[#A3D929] text-[10px] font-extrabold flex items-center justify-center border-2 border-[#FAF7E8]">
                    {cartItems.length}
                  </span>
                )}
              </button>
            </div>

            {/* 4. Tabungan */}
            <button
              type="button"
              onClick={() => selectTab('tabungan')}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${activeTab === 'tabungan' ? 'text-[#F06418]' : 'text-[#436152]'
                }`}
            >
              <Wallet className="w-5 h-5" />
              <span>Tabungan</span>
            </button>

            {/* 5. Menu Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${mobileOpen ? 'text-[#F06418]' : 'text-[#436152]'
                }`}
            >
              <Menu className="w-5 h-5" />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
