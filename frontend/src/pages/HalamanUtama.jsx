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
import { useAuth } from '../context/KonteksAutentikasi';
import logoDigitech from '../assets/logo-digitech.png';
import KolaseTokoUmkm from '../components/KolaseTokoUmkm';
import IlustrasiVisiMisi from '../components/IlustrasiVisiMisi';
import CaraKerjaInfografis from '../components/CaraKerjaInfografis';

const NAV_LINKS = [
  { href: '#tentang', label: 'Tentang' },
  { href: '#visi-misi', label: 'Visi & Misi' },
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
    accent: 'bg-[#E4EEF8] text-[#D9540E]',
  },
  {
    icon: Wallet,
    title: 'Multi-Dompet & Transfer',
    description:
      'Pantau saldo laci kasir, rekening bank, hingga dompet digital dalam satu layar, termasuk catat mutasi antar dompet.',
    accent: 'bg-[#E4EEF8] text-[#CA8A04]',
  },
  {
    icon: HandCoins,
    title: 'Hutang & Piutang',
    description:
      'Kelola tagihan pelanggan dan kewajiban ke supplier lengkap dengan tanggal jatuh tempo dan riwayat cicilan.',
    accent: 'bg-[#FCE8EA] text-[#F06418]',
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
    step: '01',
    title: 'Daftarkan Usaha',
    description:
      'Buat akun pemilik usaha dalam 1 menit, isi nama toko atau UMKM Anda, dan langsung masuk ke ruang kerja.',
  },
  {
    step: '02',
    title: 'Atur Dompet & Kas',
    description:
      'Tambahkan dompet tunai, rekening bank, maupun QRIS agar seluruh arus uang masuk dan keluar tercatat rapi.',
  },
  {
    step: '03',
    title: 'Catat Transaksi Harian',
    description:
      'Input penjualan, belanja bahan, hingga catatan hutang-piutang pelanggan dengan cepat tanpa nota tercecer.',
  },
  {
    step: '04',
    title: 'Kelola Anggaran & Tagihan',
    description:
      'Tetapkan batas pengeluaran rutin dan pantau jadwal tagihan usaha agar kas operasional tetap aman.',
  },
  {
    step: '05',
    title: 'Pantau Laba & Berkembang',
    description:
      'Lihat laporan laba rugi dan tren arus kas secara real-time untuk mengambil keputusan bisnis yang tepat.',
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
    <div className="w-9 h-9 rounded-full bg-[#F06418] text-[#0F4C36] flex items-center justify-center shrink-0 shadow-sm font-display font-extrabold text-base relative">
      K
      <span className="w-3 h-3 rounded-full bg-[#F06418] border-2 border-[#0F4C36] absolute -top-0.5 -right-0.5" />
    </div>
  );
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF7E8] text-[#0F4C36] font-sans overflow-x-hidden">
      {/* Sticky Clean Navbar */}
      <header className="sticky top-0 z-50 bg-[#FAF7E8]/90 backdrop-blur-md border-b border-[#D6DFC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <BrandMark />
            <div className="leading-none">
              <span className="font-display text-xl font-extrabold tracking-tight text-[#0F4C36] block">
                KasUs
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6F877A]">
                Keuangan UMKM
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#345243]">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#F06418] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0F4C36] hover:bg-[#146346] text-white text-sm font-semibold transition-colors shadow-sm"
              >
                <span>Buka Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-sm font-semibold text-[#0F4C36] hover:bg-[#FAF7E8] transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="btn-lime-glossy inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-[#0F4C36] text-sm font-extrabold transition-all"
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
            className="md:hidden p-2 rounded-xl border border-[#D6DFC8] bg-white text-[#0F4C36]"
            aria-label="Buka menu navigasi"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#D6DFC8] bg-[#FAF7E8] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-1.5">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-xl text-sm font-semibold text-[#0F4C36] hover:bg-[#FAF7E8]"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="pt-2 border-t border-[#D6DFC8] flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-full bg-[#0F4C36] text-white text-sm font-semibold"
                >
                  Buka Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-full border border-[#0F4C36]/20 bg-white text-[#0F4C36] text-sm font-semibold"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-full bg-[#F06418] text-white text-sm font-semibold"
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
      <section id="top" className="relative bg-[#FAF7E8] pt-6 pb-4 sm:pt-14 sm:pb-0 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#F06418]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#F06418]/12 blur-3xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-12 gap-3 sm:gap-8 items-center lg:items-end">
            {/* Left Copy Column */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="col-span-6 text-left pb-2 sm:pb-4 lg:pb-16 self-center"
            >
              <h1 className="font-display text-lg sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#0F4C36] leading-[1.12]">
                Kelola Kas Usaha Lebih Rapi,{' '}
                <span className="text-[#F06418]">Tanpa Ribet Hitung Manual.</span>
              </h1>

              <p className="mt-2 sm:mt-5 text-[10px] sm:text-lg text-[#436152] max-w-xl leading-snug sm:leading-relaxed">
                <strong>KasUs</strong> membantu pemilik cafe, toko, dan UMKM mencatat penjualan,
                memantau multi-dompet, menagih piutang, hingga menyusun laporan laba rugi dalam satu
                aplikasi yang ringan.
              </p>

              <div className="mt-3 sm:mt-8 flex flex-row flex-wrap items-center justify-start gap-2 sm:gap-3.5">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-7 sm:py-3.5 rounded-full bg-[#F06418] hover:bg-[#D9540E] text-white font-semibold text-[10px] sm:text-base transition-all"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="btn-lime-glossy inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-7 sm:py-3.5 rounded-full text-[#0F4C36] font-extrabold text-[10px] sm:text-base transition-all"
                    >
                      <span>Daftar Usaha Gratis</span>
                      <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-7 sm:py-3.5 rounded-full bg-white hover:bg-[#EFEAD2] text-[#0F4C36] border border-[#D6DFC8] font-semibold text-[10px] sm:text-base transition-all"
                    >
                      <span>Masuk ke Akun</span>
                    </Link>
                  </>
                )}
              </div>

              <div className="mt-4 sm:mt-8 pt-3 sm:pt-6 border-t border-[#D6DFC8] flex flex-wrap items-center justify-start gap-2 sm:gap-5 text-[9px] sm:text-xs font-semibold text-[#577364]">
                <span className="inline-flex items-center gap-1 sm:gap-1.5">
                  <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-[#059669]" />
                  Gratis untuk mulai
                </span>
                <span className="inline-flex items-center gap-1 sm:gap-1.5">
                  <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-[#059669]" />
                  Multi-dompet &amp; kasir
                </span>
                <span className="inline-flex items-center gap-1 sm:gap-1.5">
                  <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-[#059669]" />
                  Laporan laba rugi otomatis
                </span>
              </div>
            </motion.div>

            {/* Right Showcase: Scrapbook Storefront Photo Collage */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="col-span-6 relative flex items-end justify-center pt-1 lg:pt-0 pb-2 lg:pb-6"
            >
              <KolaseTokoUmkm />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Feature Strip Marquee */}
      <div className="bg-[#A3D929] text-[#0F4C36] py-3.5 sm:py-4 border-y-2 border-[#0F4C36] overflow-hidden">
        <div className="marquee-track text-xs sm:text-sm font-extrabold whitespace-nowrap">
          {[0, 1].map((loopIdx) => (
            <div key={loopIdx} className="flex items-center gap-6 pr-6 shrink-0">
              {FEATURE_STRIP.map((item) => (
                <div key={`${loopIdx}-${item}`} className="flex items-center gap-6">
                  <span className="text-[#0F4C36]">{item}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F06418] inline-block shrink-0" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Tentang Web (Perkenalan: Ilustrasi Pegawai + Penjelasan Tanpa Kotak) */}
      <section id="tentang" className="relative py-10 sm:py-24 bg-[#FAF7E8] border-b border-[#D6DFC8] overflow-hidden">
        <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center">
            {/* Sebelah Kiri (Atas di Mobile): Gambar Pegawai */}
            <div className="col-span-12 lg:col-span-5 relative flex items-center justify-center py-2 lg:py-0">
              <div className="pointer-events-none absolute -bottom-2 w-48 sm:w-64 h-5 sm:h-6 rounded-full bg-[#0F4C36]/10 blur-md" />
              <img
                src="/pegawai.png"
                alt="Ilustrasi Pegawai KasUs"
                className="relative z-10 w-full max-w-[260px] sm:max-w-[360px] lg:max-w-[580px] scale-105 lg:scale-125 h-auto object-contain mix-blend-multiply select-none"
              />
            </div>

            {/* Sebelah Kanan (Bawah di Mobile): Penjelasan Tanpa Kotak (Format Justify) */}
            <div className="col-span-12 lg:col-span-7 space-y-4 sm:space-y-6">
              <h3 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-extrabold text-[#0F4C36] leading-[1.14]">
                Pembukuan yang{' '}
                <span className="font-serifItalic italic font-normal text-[#F06418]">
                  berjiwa usaha,
                </span>{' '}
                bukan sekadar angka.
              </h3>

              <div className="space-y-3 sm:space-y-4 text-sm sm:text-base text-[#436152] leading-relaxed text-justify">
                <p>
                  Dibangun khusus untuk ritme cepat pelaku UMKM Indonesia—mulai dari warung kopi,
                  toko sembako, usaha kuliner, hingga jasa kreatif—KasUs hadir menggantikan buku
                  kas fisik yang rentan hilang, terselip, atau rusak.
                </p>
                <p>
                  Banyak usaha kecil memiliki penjualan ramai, namun kesulitan mengetahui berapa
                  laba bersih yang sebenarnya tersisa karena pencatatan kas tercampur dengan
                  keuangan pribadi. KasUs menyatukan alur kas, dompet rekening, catatan
                  hutang-piutang, serta tagihan rutin agar setiap pemilik usaha dapat melihat
                  kondisi bisnisnya secara jernih kapan pun dibutuhkan.
                </p>
              </div>

              {/* Atribusi Digitech University (Rata Kanan) */}
              <div className="pt-4 sm:pt-5 border-t border-[#D6DFC8] flex items-center justify-end gap-2.5 sm:gap-3 text-right">
                <div>
                  <p className="text-[10px] sm:text-[11px] font-medium text-[#577364]">Didukung oleh</p>
                  <p className="font-display text-xs sm:text-sm font-extrabold text-[#0F4C36]">
                    Digitech University
                  </p>
                </div>
                <img
                  src={logoDigitech}
                  alt="Logo Digitech University"
                  className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visi & Misi Section (Box-Free Editorial Layout + B&W Illustration) */}
      <section id="visi-misi" className="py-10 sm:py-24 bg-[#0F4C36] text-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-12 gap-4 sm:gap-12 lg:gap-14 items-start">
            {/* Left Column: Headline, Visi Pull-Quote (no box) & B&W Illustration */}
            <div className="col-span-5 space-y-3 sm:space-y-6">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 text-[#A3D929] text-[9px] sm:text-xs font-extrabold uppercase tracking-widest">
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#F06418]" />
                <span>Visi &amp; Misi Kami</span>
              </div>

              <h2 className="font-display text-base sm:text-4xl font-extrabold leading-tight">
                Mendorong UMKM Indonesia{' '}
                <span className="font-serifItalic italic font-normal text-[#F06418]">
                  Naik Kelas
                </span>{' '}
                Lewat Keuangan Sehat.
              </h2>

              <div className="border-l-2 border-[#A3D929] pl-2.5 sm:pl-5 space-y-1 sm:space-y-2">
                <div className="flex items-center gap-1.5 sm:gap-2 text-[#A3D929]">
                  <Compass className="w-3 h-3 sm:w-4 sm:h-4" />
                  <h3 className="font-display text-[10px] sm:text-sm font-extrabold uppercase tracking-wider">
                    Visi KasUs
                  </h3>
                </div>
                <p className="text-[9px] sm:text-base text-white/85 leading-snug sm:leading-relaxed text-justify">
                  Menjadi platform tulang punggung digitalisasi keuangan UMKM Indonesia, sehingga
                  setiap pelaku usaha—dari skala mikro hingga berkembang—memiliki kendali penuh
                  atas arus kas, profitabilitas, dan keberlanjutan bisnisnya.
                </p>
              </div>

              <div className="pt-1 sm:pt-2">
                <IlustrasiVisiMisi />
              </div>
            </div>

            {/* Right Column: 4 Pilar Misi Kami (Editorial List, Tanpa Kotak) */}
            <div className="col-span-7">
              <p className="text-[9px] sm:text-xs font-extrabold uppercase tracking-widest text-[#A3D929] mb-1 sm:mb-2">
                4 Pilar Misi Kami
              </p>

              <div className="divide-y divide-white/15 border-t border-b border-white/15">
                {MISSIONS.map((mission) => {
                  const Icon = mission.icon;
                  return (
                    <div
                      key={mission.number}
                      className="py-2.5 sm:py-6 flex items-start gap-2.5 sm:gap-6 group"
                    >
                      <span className="font-display text-base sm:text-3xl font-extrabold text-[#A3D929]/85 group-hover:text-[#F06418] transition-colors shrink-0 w-6 sm:w-10 pt-0.5">
                        {mission.number}
                      </span>

                      <div className="flex-1 space-y-0.5 sm:space-y-1.5">
                        <div className="flex items-center gap-1.5 sm:gap-2.5">
                          <Icon className="w-3 h-3 sm:w-4 sm:h-4 text-[#F06418] shrink-0" />
                          <h4 className="font-display text-xs sm:text-xl font-bold text-white leading-tight">
                            {mission.title}
                          </h4>
                        </div>
                        <p className="text-[9px] sm:text-base text-white/75 leading-snug sm:leading-relaxed text-justify">
                          {mission.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cara Kerja (Animated 5-Panel Comic Bento) */}
      <section id="cara-kerja" className="py-10 sm:py-24 bg-[#FAF7E8] border-y border-[#D6DFC8]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex flex-row items-end justify-between gap-3 mb-6 sm:mb-10 max-w-5xl mx-auto">
            <div>
              <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-[#F06418]">
                Cara Kerja
              </span>
              <h2 className="font-display text-xl sm:text-4xl font-extrabold text-[#0F4C36] mt-0.5 sm:mt-1">
                Mulai Teratur dalam{' '}
                <span className="font-serifItalic italic font-normal text-[#F06418]">
                  5 Langkah
                </span>
              </h2>
            </div>
            <p className="text-[9px] sm:text-sm font-semibold uppercase tracking-wide text-[#577364] max-w-[140px] sm:max-w-xs text-right">
              Panduan ringkas pelaku UMKM — cukup lewat browser HP atau laptop toko Anda.
            </p>
          </div>

          <CaraKerjaInfografis steps={STEPS} />
        </div>
      </section>

      {/* Final CTA Banner (Vibrant Orange Patterned Band + nunjuk.png) */}
      <section
        className="relative py-10 sm:py-20 bg-[#F06418] text-white overflow-hidden"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255, 255, 255, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.12) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      >
        <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="max-w-3xl pr-24 sm:pr-44 lg:pr-12 text-left">
            <h2 className="font-display text-xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">
              Siap Rapikan Kas Usaha Anda Hari Ini?
            </h2>
            <p className="mt-2 sm:mt-4 text-[11px] sm:text-base font-medium text-white/90 max-w-2xl">
              Daftarkan toko Anda sekarang dan nikmati pencatatan kas, multi-dompet, serta laporan
              keuangan yang jauh lebih tenang dan terkontrol.
            </p>

            <div className="mt-4 sm:mt-8 flex flex-row flex-wrap items-center justify-start gap-2 sm:gap-3.5">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="btn-lime-glossy inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-8 sm:py-3.5 rounded-full text-[#0F4C36] font-extrabold text-xs sm:text-base transition-all"
                >
                  <span>Buka Dashboard Sekarang</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="btn-lime-glossy inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-8 sm:py-3.5 rounded-full text-[#0F4C36] font-extrabold text-xs sm:text-base transition-all"
                  >
                    <span>Daftar Usaha Gratis</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-8 sm:py-3.5 rounded-full bg-white/95 hover:bg-white text-[#0F4C36] font-semibold text-xs sm:text-base transition-colors"
                  >
                    <span>Masuk ke Akun</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Ilustrasi nunjuk.png di ujung kanan */}
        <img
          src="/nunjuk.png"
          alt="Ilustrasi Pegawai KasUs Menunjuk"
          className="pointer-events-none select-none absolute right-1 sm:right-4 lg:right-10 bottom-0 h-[76%] sm:h-[85%] lg:h-[88%] max-h-[190px] sm:max-h-[280px] lg:max-h-[340px] w-auto object-contain object-bottom mix-blend-multiply"
        />
      </section>

      {/* Footer */}
      <footer className="bg-[#0F4C36] text-white py-8 sm:py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-4 gap-4 sm:gap-8 pb-6 sm:pb-8 border-b border-white/10">
            <div className="col-span-2 space-y-2 sm:space-y-3">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <BrandMark />
                <span className="font-display text-base sm:text-xl font-extrabold">KasUs</span>
              </div>
              <p className="text-[10px] sm:text-sm text-white/65 max-w-sm leading-snug sm:leading-relaxed">
                Aplikasi manajemen kas, multi-dompet, hutang-piutang, dan laporan keuangan untuk
                UMKM Indonesia. Didukung oleh Digitech.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-xs sm:text-sm text-white mb-2 sm:mb-3">Navigasi</h4>
              <ul className="space-y-1.5 sm:space-y-2 text-[10px] sm:text-sm text-white/65">
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="hover:text-[#F06418] transition-colors">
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
                  <Link to="/login" className="hover:text-[#F06418] transition-colors">
                    Masuk
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#F06418] transition-colors">
                    Daftar Usaha Baru
                  </Link>
                </li>
                <li>
                  <Link to="/forgot-password" className="hover:text-[#F06418] transition-colors">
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
