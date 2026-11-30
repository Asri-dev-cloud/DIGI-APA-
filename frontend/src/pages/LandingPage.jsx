import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Wallet,
  ArrowLeftRight,
  HandCoins,
  PiggyBank,
  FileBarChart2,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Menu,
  X,
  TrendingUp,
  Target,
  Compass,
  Users,
  Clock,
  Store,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import logoDigitech from '../assets/logo-digitech.png';
import g1Bg from '../../g1.png';

const NAV_LINKS = [
  { href: '#tentang', label: 'Tentang' },
  { href: '#visi-misi', label: 'Visi & Misi' },
  { href: '#fitur', label: 'Fitur' },
  { href: '#cara-kerja', label: 'Cara Kerja' },
];

const FEATURE_STRIP = [
  'Catat Kas Harian',
  'Multi-Dompet & Rekening',
  'Hutang & Piutang',
  'Anggaran & Tagihan Rutin',
  'Laporan Laba Rugi',
  'Akses Tim & Audit',
];

const MISSIONS = [
  {
    number: '01',
    icon: Clock,
    title: 'Pencatatan Tanpa Rumit',
    description:
      'Menghilangkan kerumitan akuntansi manual agar pemilik usaha dapat mencatat kas masuk, kas keluar, dan nota dalam hitungan detik.',
  },
  {
    number: '02',
    icon: Wallet,
    title: 'Pisahkan Kas Usaha & Pribadi',
    description:
      'Membantu UMKM menata dompet tunai, rekening bank, dan QRIS secara terpisah sehingga arus kas usaha selalu sehat dan terukur.',
  },
  {
    number: '03',
    icon: TrendingUp,
    title: 'Keputusan Berbasis Data',
    description:
      'Menyajikan laporan laba rugi, proyeksi anggaran, dan kontrol piutang real-time agar setiap toko siap berkembang dan naik kelas.',
  },
  {
    number: '04',
    icon: ShieldCheck,
    title: 'Kolaborasi Tim yang Aman',
    description:
      'Memberikan akses peran Owner dan Staf dengan jejak audit transparan sehingga operasional harian tetap terkendali meski pemilik tidak di tempat.',
  },
];

const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: 'Kas Masuk & Keluar',
    description:
      'Catat penjualan harian, belanja stok, dan biaya operasional lengkap dengan kategori serta lampiran foto nota.',
    accent: 'bg-[#FFF7ED] text-[#EA580C]',
  },
  {
    icon: Wallet,
    title: 'Multi-Dompet & Transfer',
    description:
      'Pantau saldo laci kasir, rekening bank, hingga dompet digital dalam satu layar, termasuk catat mutasi antar dompet.',
    accent: 'bg-[#FEF9C3] text-[#CA8A04]',
  },
  {
    icon: HandCoins,
    title: 'Hutang & Piutang',
    description:
      'Kelola tagihan pelanggan dan kewajiban ke supplier lengkap dengan tanggal jatuh tempo dan riwayat cicilan.',
    accent: 'bg-[#FEE2E2] text-[#DC2626]',
  },
  {
    icon: PiggyBank,
    title: 'Anggaran & Tagihan Rutin',
    description:
      'Tetapkan batas anggaran bulanan dan pengingat tagihan rutin seperti sewa tempat, listrik, dan gaji karyawan.',
    accent: 'bg-[#ECFDF5] text-[#059669]',
  },
  {
    icon: FileBarChart2,
    title: 'Laporan Laba Rugi',
    description:
      'Rekap otomatis pemasukan, pengeluaran, dan margin keuntungan per periode yang rapi serta siap cetak.',
    accent: 'bg-[#EFF6FF] text-[#2563EB]',
  },
  {
    icon: Users,
    title: 'Data Kontak & Tim Audit',
    description:
      'Simpan profil pelanggan/supplier terintegrasi dan pantau setiap aktivitas perubahan data oleh tim toko.',
    accent: 'bg-[#F3E8FF] text-[#7C3AED]',
  },
];

const STEPS = [
  {
    step: '1',
    title: 'Daftarkan Usaha Anda',
    description:
      'Buat akun pemilik usaha dalam 1 menit, isi nama toko atau UMKM Anda, dan langsung masuk ke ruang kerja.',
  },
  {
    step: '2',
    title: 'Atur Dompet & Catat Transaksi',
    description:
      'Tambahkan dompet tunai, rekening, atau QRIS, lalu catat setiap pemasukan, pengeluaran, maupun hutang-piutang.',
  },
  {
    step: '3',
    title: 'Pantau Laporan & Kembangkan Bisnis',
    description:
      'Lihat ringkasan laba rugi, tren arus kas, dan status anggaran secara real-time untuk mengambil keputusan tepat.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Dulu uang laci kasir sering selisih sama catatan buku. Sejak pakai KasUs, omzet harian, transfer QRIS, dan belanja bahan langsung klop.',
    author: 'Rina Kusuma',
    role: 'Pemilik Kedai Kopi Senja',
  },
  {
    quote:
      'Fitur hutang-piutangnya sangat membantu toko kelontong kami menagih tempo pelanggan tepat waktu tanpa takut ada nota yang terselip.',
    author: 'Hendra Wijaya',
    role: 'Owner Toko Berkah Mandiri',
  },
  {
    quote:
      'Tampilannya bersih dan gampang dipahami kasir baru. Saya bisa cek laporan laba rugi toko dari rumah kapan saja.',
    author: 'Dewi Sartika',
    role: 'Pengusaha Kuliner Nusantara',
  },
];

function BrandMark() {
  return (
    <div className="w-9 h-9 rounded-full bg-[#F2B705] text-[#151719] flex items-center justify-center shrink-0 shadow-sm font-display font-extrabold text-base relative">
      K
      <span className="w-3 h-3 rounded-full bg-[#E04F25] border-2 border-[#151719] absolute -top-0.5 -right-0.5" />
    </div>
  );
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#151719] font-sans overflow-x-hidden">
      {/* Sticky Clean Navbar */}
      <header className="sticky top-0 z-50 bg-[#FBF8F1]/90 backdrop-blur-md border-b border-[#E6E0D4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <BrandMark />
            <div className="leading-none">
              <span className="font-display text-xl font-extrabold tracking-tight text-[#151719] block">
                KasUs
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A746B]">
                Keuangan UMKM
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#3D3A35]">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#FF6B00] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#151719] hover:bg-[#2A2D31] text-white text-sm font-semibold transition-colors shadow-sm"
              >
                <span>Buka Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-sm font-semibold text-[#151719] hover:bg-[#EFEAE0] transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#FF6B00] hover:bg-[#E85D00] text-white text-sm font-semibold transition-colors shadow-[0_6px_16px_-4px_rgba(255,107,0,0.45)]"
                >
                  <span>Daftar Gratis</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl border border-[#E6E0D4] bg-white text-[#151719]"
            aria-label="Buka menu navigasi"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E6E0D4] bg-[#FBF8F1] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-1.5">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-xl text-sm font-semibold text-[#151719] hover:bg-[#EFEAE0]"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="pt-2 border-t border-[#E6E0D4] flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-full bg-[#151719] text-white text-sm font-semibold"
                >
                  Buka Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-full border border-[#151719]/20 bg-white text-[#151719] text-sm font-semibold"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-full bg-[#FF6B00] text-white text-sm font-semibold"
                  >
                    Daftar Usaha Gratis
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Split Editorial & Kiosk Showcase Hero */}
      <section id="top" className="relative bg-[#FBF8F1] pt-10 pb-0 sm:pt-14 sm:pb-0 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#F2B705]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#FF6B00]/12 blur-3xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 items-end">
            {/* Left Copy Column */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 text-center lg:text-left pb-4 lg:pb-16 self-center"
            >
              <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#151719] leading-[1.12]">
                Kelola Kas Usaha Lebih Rapi,{' '}
                <span className="text-[#FF6B00]">Tanpa Ribet Hitung Manual.</span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#4B4740] max-w-xl mx-auto lg:mx-0 leading-relaxed">
                <strong>KasUs</strong> membantu pemilik cafe, toko, dan UMKM mencatat penjualan,
                memantau multi-dompet, menagih piutang, hingga menyusun laporan laba rugi dalam satu
                aplikasi yang ringan.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#FF6B00] hover:bg-[#E85D00] text-white font-semibold text-base shadow-[0_10px_24px_-6px_rgba(255,107,0,0.45)] transition-all"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#FF6B00] hover:bg-[#E85D00] text-white font-semibold text-base shadow-[0_10px_24px_-6px_rgba(255,107,0,0.45)] transition-all"
                    >
                      <span>Daftar Usaha Gratis</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white hover:bg-[#F3EEE3] text-[#151719] border border-[#151719]/15 font-semibold text-base transition-all shadow-sm"
                    >
                      <span>Masuk ke Akun</span>
                    </Link>
                  </>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-[#E6E0D4] flex flex-wrap items-center justify-center lg:justify-start gap-5 text-xs font-semibold text-[#5C574F]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                  Gratis untuk mulai
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                  Multi-dompet &amp; kasir
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                  Laporan laba rugi otomatis
                </span>
              </div>
            </motion.div>

            {/* Right Showcase: Illustrated Kios / Toko UMKM with g1.png */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-6 relative flex items-end justify-center pt-4 lg:pt-0"
            >
              <div className="relative w-full max-w-[490px] mx-auto pt-4">
                {/* Soft Marigold Glow Behind Kiosk */}
                <div className="pointer-events-none absolute inset-x-8 top-10 bottom-0 rounded-t-[40px] bg-[#F2B705]/30 blur-2xl" />

                {/* Kiosk Top Signboard */}
                <div className="relative z-20 mx-auto w-[68%] rounded-t-2xl bg-[#151719] px-4 py-2.5 text-center border-2 border-b-0 border-[#151719] shadow-md">
                  <div className="flex items-center justify-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#F2B705]" />
                    <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide text-white uppercase">
                      Kios &amp; Cafe UMKM
                    </span>
                    <span className="w-2 h-2 rounded-full bg-[#FF6B00]" />
                  </div>
                </div>

                {/* Scalloped Striped Awning Canopy */}
                <div className="relative z-20 mx-auto w-[104%] -ml-[2%]">
                  <div className="grid grid-cols-6 rounded-t-xl overflow-hidden border-2 border-[#151719] shadow-lg bg-[#151719]">
                    {[0, 1, 2, 3, 4, 5].map((stripe) => (
                      <div
                        key={stripe}
                        className={`h-11 sm:h-14 ${
                          stripe % 2 === 0 ? 'bg-[#FF6B00]' : 'bg-[#FBF8F1]'
                        } border-r last:border-r-0 border-[#151719]/20 relative`}
                      >
                        <div
                          className={`absolute -bottom-3 inset-x-0 h-5 rounded-b-full border-b-2 border-[#151719] ${
                            stripe % 2 === 0 ? 'bg-[#E04F25]' : 'bg-[#EFEAE0]'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Kiosk Storefront Body Filled with g1.png */}
                <div className="relative z-10 mx-auto w-[92%] border-x-[6px] border-[#151719] bg-[#151719] overflow-hidden shadow-elevated">
                  <div className="relative aspect-[4/3.1] w-full overflow-hidden">
                    <img
                      src={g1Bg}
                      alt="Kolase Pelaku UMKM Indonesia"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#151719]/70 via-transparent to-[#151719]/30" />
                  </div>

                  {/* Kiosk Counter Ledge Flush with Bottom Ribbon */}
                  <div className="h-4 bg-[#F2B705] border-t-2 border-[#151719]" />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Feature Strip */}
      <div className="bg-[#151719] text-white py-4 border-y border-[#151719]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm font-semibold">
          {FEATURE_STRIP.map((item, idx) => (
            <div key={item} className="flex items-center gap-3">
              <span className="text-[#FBF8F1]">{item}</span>
              {idx < FEATURE_STRIP.length - 1 && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#F2B705] hidden sm:inline-block" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tentang Web (Perkenalan) */}
      <section id="tentang" className="py-16 sm:py-24 bg-[#FBF8F1] border-b border-[#E6E0D4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-[28px] bg-[#151719] text-white p-7 sm:p-9 relative overflow-hidden">
                <div className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full bg-[#F2B705]/20" />
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#F2B705] text-xs font-bold mb-5">
                  <Store className="w-3.5 h-3.5" />
                  <span>Tentang KasUs</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                  Dibangun khusus untuk ritme cepat pelaku UMKM Indonesia.
                </h2>
                <p className="mt-4 text-sm text-white/75 leading-relaxed">
                  Mulai dari warung kopi, toko sembako, usaha kuliner, hingga jasa kreatif—KasUs
                  hadir menggantikan buku kas fisik yang rentan hilang atau rusak.
                </p>

                <div className="mt-7 pt-6 border-t border-white/15 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={logoDigitech}
                      alt="Logo Digitech"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] text-white/60 font-medium">Didukung oleh</p>
                    <p className="text-sm font-bold text-white">Digitech Ecosystem</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#E04F25]">
                Perkenalan Platform
              </span>
              <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-[#151719] leading-tight">
                Pembukuan yang{' '}
                <span className="font-serifItalic italic font-normal text-[#FF6B00]">
                  berjiwa usaha,
                </span>{' '}
                bukan sekadar angka.
              </h3>
              <p className="text-base text-[#4B4740] leading-relaxed">
                Banyak usaha kecil memiliki penjualan ramai, namun kesulitan mengetahui berapa laba
                bersih yang sebenarnya tersisa karena pencatatan kas tercampur dengan keuangan
                pribadi. KasUs menyatukan alur kas, dompet rekening, catatan hutang-piutang, serta
                tagihan rutin agar setiap pemilik usaha dapat melihat kondisi bisnisnya secara jernih
                kapan pun dibutuhkan.
              </p>

              <div className="grid sm:grid-cols-3 gap-4 pt-2">
                <div className="rounded-2xl bg-white border border-[#E6E0D4] p-4">
                  <p className="font-display text-2xl font-extrabold text-[#151719]">100%</p>
                  <p className="text-xs font-semibold text-[#5C574F] mt-1">
                    Pencatatan kas &amp; nota terpusat
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#E6E0D4] p-4">
                  <p className="font-display text-2xl font-extrabold text-[#FF6B00]">Multi</p>
                  <p className="text-xs font-semibold text-[#5C574F] mt-1">
                    Dompet tunai, bank &amp; e-wallet
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#E6E0D4] p-4">
                  <p className="font-display text-2xl font-extrabold text-[#059669]">Real-Time</p>
                  <p className="text-xs font-semibold text-[#5C574F] mt-1">
                    Pantau laba rugi setiap saat
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visi & Misi Section (Dark Charcoal Editorial Band) */}
      <section id="visi-misi" className="py-16 sm:py-24 bg-[#151719] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2B705]/15 text-[#F2B705] text-xs font-bold uppercase tracking-wider">
                <Target className="w-3.5 h-3.5" />
                Visi &amp; Misi Kami
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
                Mendorong UMKM Indonesia{' '}
                <span className="font-serifItalic italic font-normal text-[#F2B705]">
                  Naik Kelas
                </span>{' '}
                Lewat Keuangan Sehat.
              </h2>

              <div className="rounded-2xl bg-white/5 border border-white/10 p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-[#F2B705]">
                  <Compass className="w-5 h-5" />
                  <h3 className="font-display text-lg font-bold text-white">Visi KasUs</h3>
                </div>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                  Menjadi platform tulang punggung digitalisasi keuangan UMKM Indonesia, sehingga
                  setiap pelaku usaha—dari skala mikro hingga berkembang—memiliki kendali penuh
                  atas arus kas, profitabilitas, dan keberlanjutan bisnisnya.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-widest text-white/50 mb-4">
                4 Pilar Misi Kami
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                {MISSIONS.map((mission) => {
                  const Icon = mission.icon;
                  return (
                    <div
                      key={mission.number}
                      className="rounded-2xl bg-[#1E2124] border border-white/10 p-6 hover:border-[#F2B705]/50 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-10 h-10 rounded-xl bg-[#F2B705]/15 text-[#F2B705] flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="font-display text-sm font-bold text-white/30">
                          {mission.number}
                        </span>
                      </div>
                      <h4 className="font-display text-lg font-bold text-white mb-2">
                        {mission.title}
                      </h4>
                      <p className="text-sm text-white/70 leading-relaxed">{mission.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fitur Utama */}
      <section id="fitur" className="py-16 sm:py-24 bg-[#F7F4EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C] text-xs font-bold uppercase tracking-wider mb-3">
              Mengapa Memilih KasUs
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#151719]">
              Semua Kebutuhan Keuangan Usaha dalam Satu Tempat
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#4B4740]">
              Dirancang agar ringkas dipakai setiap hari, namun cukup lengkap untuk memantau
              kesehatan finansial usaha Anda.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl bg-white border border-[#E6E0D4] p-6 shadow-card hover:shadow-elevated transition-shadow"
                >
                  <div
                    className={`w-11 h-11 rounded-xl ${feature.accent} flex items-center justify-center mb-4`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#151719] mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-[#5C574F] leading-relaxed">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cara Kerja */}
      <section id="cara-kerja" className="py-16 sm:py-24 bg-[#FBF8F1] border-y border-[#E6E0D4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#FF6B00]">
                Cara Kerja
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#151719] mt-2">
                Mulai Teratur dalam 3 Langkah
              </h2>
            </div>
            <p className="text-sm text-[#5C574F] max-w-md">
              Tidak perlu instalasi rumit. Cukup buka lewat browser HP atau laptop toko Anda.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-white border border-[#E6E0D4] p-6 sm:p-7 relative"
              >
                <div className="w-10 h-10 rounded-full bg-[#151719] text-[#F2B705] font-display font-extrabold text-lg flex items-center justify-center mb-5">
                  {item.step}
                </div>
                <h3 className="font-display text-xl font-bold text-[#151719] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[#5C574F] leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Suara Pelaku UMKM (Terracotta Editorial Band) */}
      <section className="py-16 sm:py-20 bg-[#E04F25] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-white/75">
              Cerita Pengguna
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold mt-2">
              Dipercaya Pelaku Usaha Harian
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => (
              <div
                key={item.author}
                className="rounded-2xl bg-black/15 border border-white/15 p-6 flex flex-col justify-between gap-5"
              >
                <p className="text-sm sm:text-base text-white/95 leading-relaxed">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <div className="pt-3 border-t border-white/15">
                  <p className="font-bold text-sm text-white">{item.author}</p>
                  <p className="text-xs text-white/75">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Banner (Marigold Band) */}
      <section className="py-14 sm:py-20 bg-[#F2B705] text-[#151719]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">
            Siap Rapikan Kas Usaha Anda Hari Ini?
          </h2>
          <p className="mt-4 text-sm sm:text-base font-medium text-[#151719]/80 max-w-2xl mx-auto">
            Daftarkan toko Anda sekarang dan nikmati pencatatan kas, multi-dompet, serta laporan
            keuangan yang jauh lebih tenang dan terkontrol.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#151719] hover:bg-[#2A2D31] text-white font-semibold text-base transition-colors"
              >
                <span>Buka Dashboard Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#151719] hover:bg-[#2A2D31] text-white font-semibold text-base transition-colors"
                >
                  <span>Daftar Usaha Gratis</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white/90 hover:bg-white text-[#151719] font-semibold text-base transition-colors"
                >
                  <span>Masuk ke Akun</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#151719] text-white py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-white/10">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-display text-xl font-extrabold">KasUs</span>
              </div>
              <p className="text-sm text-white/65 max-w-sm leading-relaxed">
                Aplikasi manajemen kas, multi-dompet, hutang-piutang, dan laporan keuangan untuk
                UMKM Indonesia. Didukung oleh Digitech.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-sm text-white mb-3">Navigasi</h4>
              <ul className="space-y-2 text-sm text-white/65">
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="hover:text-[#F2B705] transition-colors">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-sm text-white mb-3">Akses Akun</h4>
              <ul className="space-y-2 text-sm text-white/65">
                <li>
                  <Link to="/login" className="hover:text-[#F2B705] transition-colors">
                    Masuk
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#F2B705] transition-colors">
                    Daftar Usaha Baru
                  </Link>
                </li>
                <li>
                  <Link to="/forgot-password" className="hover:text-[#F2B705] transition-colors">
                    Lupa Kata Sandi
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
            <p>&copy; {new Date().getFullYear()} KasUs — Didukung oleh Digitech. Semua hak dilindungi.</p>
            <p>Manajemen Kas &amp; Keuangan UMKM Indonesia</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
