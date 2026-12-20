import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Wallet,
  Recycle,
  Sprout,
  ShieldCheck,
  CheckCircle2,
  Menu,
  X,
  TrendingUp,
  ShoppingCart,
} from 'lucide-react';
import { useAuth } from '../context/KonteksAutentikasi';
import logoDigitech from '../assets/logo-digitech.png';
import KolaseTokoUmkm from '../components/KolaseTokoUmkm';
import CaraKerjaInfografis from '../components/CaraKerjaInfografis';
import BrosurModal from '../components/BrosurModal';

const NAV_LINKS = [
  { href: '#tentang', label: 'Tentang Bumi Hade' },
  { href: '#visi-misi', label: 'Visi & Misi' },
  { href: '#cara-kerja', label: 'Cara Kerja' },
];

const FEATURE_STRIP = [
  'Buruan SAE / Hade',
  'Bank Sampah Terpilah',
  'Rumah Maggot',
  'POS Hasil Panen',
  'Manajemen Kas & Pesanan',
  'Tabungan Pribadi Warga',
];

const MISSIONS = [
  {
    number: '01',
    icon: Recycle,
    title: 'Membudayakan Pemilahan dari Rumah',
    description:
      'Mendorong setiap keluarga untuk memilah sampah organik dan anorganik sejak dari sumbernya agar mudah diolah dan bernilai guna.',
  },
  {
    number: '02',
    icon: Sprout,
    title: 'Mengembangkan Ekosistem Sirkular',
    description:
      'Mengintegrasikan pengelolaan Rumah Maggot (BSF), Bank Sampah, dan Buruan Sae untuk mengubah limbah menjadi produk bermanfaat serta bernilai ekonomi.',
  },
  {
    number: '03',
    icon: ShieldCheck,
    title: 'Menanamkan Edukasi Lingkungan Sejak Dini',
    description:
      'Menghadirkan fasilitas edukasi dan taman bermain ramah anak (kelompok bermain, TK, hingga SD) agar kepedulian lingkungan tumbuh menjadi kebiasaan hingga dewasa.',
  },
  {
    number: '04',
    icon: Wallet,
    title: 'Mewujudkan Tata Kelola Transparan & Digital',
    description:
      'Memanfaatkan sistem pencatatan kas dan transaksi digital yang rapi, akuntabel, dan mudah diakses oleh pengurus maupun warga.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Daftar Akun Warga & Pengurus',
    description:
      'Warga Bumi Hade RW 11 dapat mendaftar akun mandiri dengan kode unik BH-XXX, sementara Admin mengatur akses tim pengelola SakuBumi.',
  },
  {
    step: '02',
    title: 'Atur Kas, Produk & Tarif Sampah',
    description:
      'Siapkan dompet kas, katalog hasil panen Buruan SAE, serta 33 kategori harga Bank Sampah yang transparan.',
  },
  {
    step: '03',
    title: 'Setor Sampah & Belanja Hasil Panen',
    description:
      'Pengurus menimbang setoran sampah terpilah warga, sementara warga dapat memesan hasil panen langsung melalui Portal Warga dan kasir POS.',
  },
  {
    step: '04',
    title: 'Jual ke Bank Sampah Bersinar & Tabungan Warga',
    description:
      'Pengurus mencatat penjualan sampah ke Bank Sampah Bersinar secara rapi, dan warga dapat memantau saldo tabungannya secara transparan.',
  },
  {
    step: '05',
    title: 'Pantau Kas & Tabungan Pribadi',
    description:
      'Pengurus memantau laporan kas dan laba rugi real-time, sementara warga memantau saldo tabungan pribadi serta status pesanannya setelah login.',
  },
];

function BrandMark() {
  return (
    <img src="/bh%201.png" alt="SakuBumi" className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0" />
  );
}

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBrochure, setShowBrochure] = useState(
    () => Boolean(location.state?.showBrochure) || !sessionStorage.getItem('sakubumi_brosur_dismissed')
  );

  const handleCloseBrochure = () => {
    setShowBrochure(false);
    sessionStorage.setItem('sakubumi_brosur_dismissed', '1');
  };

  const dashboardPath = user?.role === 'WARGA' ? '/portal-warga' : '/dashboard';
  const dashboardLabel = user?.role === 'WARGA' ? 'Buka Portal Warga' : 'Buka Dashboard';

  return (
    <div className="min-h-screen bg-[#FAF7E8] text-[#0F4C36] font-sans overflow-x-hidden">
      <BrosurModal isOpen={showBrochure} onClose={handleCloseBrochure} />
      {/* Sticky Clean Navbar */}
      <header className="sticky top-0 z-50 bg-[#FAF7E8]/90 backdrop-blur-md border-b border-[#D6DFC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <BrandMark />
            <div className="leading-none">
              <span className="font-display text-xl font-extrabold tracking-tight text-[#0F4C36] block">
                Saku<span className="text-[#F06418]">Bumi</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6F877A]">
                Milik Bumi Hade RW 11
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#345243]">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} className="hover:text-[#F06418] transition-colors">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0F4C36] hover:bg-[#146346] text-white text-sm font-semibold transition-colors shadow-sm"
              >
                <span>{dashboardLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-sm font-semibold text-[#0F4C36] hover:bg-[#EFEAD2] transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="btn-lime-glossy inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#A3D929] text-[#0F4C36] text-sm font-extrabold transition-all"
                >
                  <span>Daftar</span>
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
                  className="px-3 py-2 rounded-xl text-sm font-semibold text-[#0F4C36]"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="pt-2 border-t border-[#D6DFC8] flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-full bg-[#0F4C36] text-white text-sm font-semibold"
                >
                  {dashboardLabel}
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-full border border-[#0F4C36]/20 bg-white text-[#0F4C36] text-sm font-semibold"
                  >
                    Masuk Pengurus
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-full bg-[#A3D929] text-[#0F4C36] text-sm font-extrabold"
                  >
                    Daftar Akun
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="top" className="relative bg-[#FAF7E8] pt-6 pb-8 sm:pt-14 sm:pb-8 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#A3D929]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#F06418]/12 blur-3xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-12 gap-4 sm:gap-8 items-center lg:items-end">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="col-span-12 lg:col-span-6 text-left pb-2 sm:pb-4 lg:pb-12 self-center"
            >
              <h1 className="font-display text-2xl sm:text-5xl lg:text-[50px] font-extrabold tracking-tight text-[#0F4C36] leading-[1.12]">
                Semua{' '}
                <span className="relative inline-block">
                  Urusan
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 120 12"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute left-0 -bottom-1 sm:-bottom-1.5 w-full h-2 sm:h-2.5 text-[#A3D929]"
                  >
                    <path
                      d="M2 7 Q 12 2, 22 7 T 42 7 T 62 7 T 82 7 T 102 7 T 118 7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{' '}
                Lingkungan Bumi Hade,{' '}
                <span className="font-signature font-normal tracking-normal text-[1.18em] text-[#F06418] inline-block">
                  Beres di Sini.
                </span>
              </h1>

              <p className="mt-3 sm:mt-5 text-xs sm:text-lg text-[#436152] max-w-xl leading-relaxed">
                <strong>SakuBumi</strong> menyatukan pencatatan kas &amp; pesanan, kasir penjualan
                hasil panen Buruan Hade, serta tabungan Bank Sampah warga Bumi Hade dalam satu ekosistem
                digital yang rapi dan terpisah dananya.
              </p>

              <div className="mt-5 sm:mt-8 flex flex-row flex-wrap items-center justify-start gap-2.5 sm:gap-3.5">
                {isAuthenticated ? (
                  <Link
                    to={dashboardPath}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#0F4C36] hover:bg-[#146346] text-white font-semibold text-sm sm:text-base transition-all"
                  >
                    <span>{dashboardLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="btn-lime-glossy inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#A3D929] text-[#0F4C36] font-extrabold text-sm sm:text-base transition-all"
                    >
                      <span>Masuk / Daftar</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <a
                      href="#tentang"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-[#EFEAD2] text-[#0F4C36] border border-[#D6DFC8] font-bold text-sm sm:text-base transition-all"
                    >
                      <span>Ayo Jelajahi</span>
                    </a>
                  </>
                )}
              </div>

              <div className="mt-5 sm:mt-8 pt-4 sm:pt-6 border-t border-[#D6DFC8] flex flex-wrap items-center justify-start gap-3 sm:gap-5 text-xs font-semibold text-[#577364]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                  POS Panen &amp; Pesanan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                  33 Kode Bank Sampah
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                  Kas &amp; Laporan Otomatis
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="col-span-12 lg:col-span-6 relative flex items-end justify-center pt-1 lg:pt-0 pb-2 lg:pb-6"
            >
              <KolaseTokoUmkm />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Feature Strip Marquee */}
      <div className="bg-[#A3D929] text-[#0F4C36] py-3.5 sm:py-4 border-y-2 border-[#0F4C36] overflow-hidden">
        <div className="marquee-track text-xs sm:text-sm font-extrabold whitespace-nowrap">
          {[0, 1].map((halfIdx) => (
            <div key={halfIdx} className="flex items-center shrink-0">
              {[0, 1].map((repIdx) => (
                <div key={`${halfIdx}-${repIdx}`} className="flex items-center gap-6 pr-6 shrink-0">
                  {FEATURE_STRIP.map((item) => (
                    <div key={`${halfIdx}-${repIdx}-${item}`} className="flex items-center gap-6 shrink-0">
                      <span className="text-[#0F4C36]">{item}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F06418] inline-block shrink-0" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Tentang Bumi Hade */}
      <section id="tentang" className="relative py-12 sm:py-24 bg-[#FAF7E8] border-b border-[#D6DFC8] overflow-hidden">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-12 gap-4 sm:gap-8 lg:gap-6 items-center">
            <div className="col-span-12 lg:col-span-4 relative flex items-center justify-center py-4 sm:py-8 lg:py-16">
              {/* Soft multi-tone gradient glow behind image (no box) */}
              <div className="pointer-events-none absolute w-64 h-64 sm:w-80 sm:h-80 lg:w-[420px] lg:h-[420px] rounded-full bg-gradient-to-tr from-[#A3D929]/45 via-[#D6EF9A]/50 to-[#F06418]/35 blur-3xl" />
              <div className="pointer-events-none absolute -top-2 left-6 w-36 h-36 lg:w-48 lg:h-48 rounded-full bg-[#A3D929]/35 blur-2xl" />
              <div className="pointer-events-none absolute bottom-2 right-6 w-40 h-40 lg:w-52 lg:h-52 rounded-full bg-[#F06418]/25 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-1 w-48 sm:w-60 lg:w-72 h-5 lg:h-6 rounded-full bg-[#0F4C36]/15 blur-md" />

              <img
                src="/bh%20pegawai.png"
                alt="Pengurus Bumi Hade"
                className="relative z-10 w-full max-w-[300px] sm:max-w-[380px] lg:max-w-none scale-110 sm:scale-125 lg:scale-[1.85] h-auto object-contain select-none drop-shadow-[0_20px_32px_rgba(15,76,54,0.18)]"
              />
            </div>

            <div className="col-span-12 lg:col-span-8 space-y-4 sm:space-y-6">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#F06418]">
                Tentang Bumi Hade
              </span>
              <h3 className="font-display text-2xl sm:text-4xl lg:text-[40px] font-extrabold text-[#0F4C36] leading-[1.14]">
                Berawal dari Krisis Sampah,{' '}
                <span className="font-serifItalic italic font-normal text-[#F06418]">
                  Tumbuh Menjadi Gerakan Bersama.
                </span>
              </h3>

              <div className="space-y-3 sm:space-y-4 text-sm sm:text-base text-[#436152] leading-relaxed text-justify">
                <p>
                  Bumi Hade lahir pada akhir tahun 2023 sebagai respons nyata warga atas darurat
                  sampah di Bandung pasca-kebakaran TPA Sarimukti. Saat tumpukan sampah tak
                  terangkut mulai mengganggu kenyamanan dan kesehatan warga, para ibu penggerak di
                  lingkungan berinisiatif mencari jalan keluar yang berkelanjutan—alih-alih membakar
                  atau mengubur sampah yang justru menimbulkan masalah baru.
                </p>
                <p>
                  Melalui pembentukan Kelompok Swadaya Masyarakat (KSM) yang diresmikan oleh
                  kelurahan serta dukungan pendanaan dari PLN, para pengurus mempelajari berbagai
                  metode pengelolaan lingkungan bersama penyuluh DLH hingga akhirnya memilih
                  budidaya Maggot BSF sebagai solusi utama pengolahan sampah organik.
                </p>
                <p>
                  Kini, Bumi Hade—yang bermakna Budaya Memilah demi lingkungan yang Hijau, Asri,
                  Damai, dan Endah—berkembang menjadi ekosistem terpadu yang mencakup Bank Sampah,
                  Rumah Maggot, Buruan Sae, Kebun Anggur, hingga Taman Bermain Edukatif. Seluruh
                  aktivitas ekonomi dan operasionalnya dikelola secara transparan melalui sistem
                  digital ini agar manfaatnya dapat dirasakan langsung oleh warga komplek maupun
                  masyarakat luas.
                </p>
              </div>

              {/* Makna Nama Bumi HADE */}
              <div className="pt-4 sm:pt-5 border-t border-[#D6DFC8] space-y-4">
                <p className="font-display text-base sm:text-lg font-extrabold text-[#0F4C36] tracking-tight">
                  Makna Nama &ldquo;Bumi HADE&rdquo;
                </p>

                {/* BUMI lead-in */}
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-[#0F4C36]">
                    BUMI <span className="font-semibold text-[#F06418]">(Budaya Memilah)</span>
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm text-[#436152] leading-relaxed">
                    Menjadikan pemilahan sampah dari rumah sebagai kunci utama pengolahan lingkungan yang efektif.
                  </p>
                </div>

                {/* H A D E open editorial grid (tanpa kotak) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 pt-1">
                  {[
                    {
                      letter: 'H',
                      title: 'Hijau',
                      desc: 'Menghidupkan ruang terbuka dan ketahanan pangan melalui Buruan Sae dan kebun anggur.',
                    },
                    {
                      letter: 'A',
                      title: 'Asri',
                      desc: 'Menciptakan lingkungan pemukiman yang bersih, sehat, dan bebas dari tumpukan maupun asap pembakaran sampah.',
                    },
                    {
                      letter: 'D',
                      title: 'Damai',
                      desc: 'Membangun keharmonisan dan semangat gotong royong antarwarga dalam menjaga rumah bersama.',
                    },
                    {
                      letter: 'E',
                      title: 'Endah (Indah)',
                      desc: 'Mewujudkan kawasan yang tertata rapi sekaligus menjadi ruang bermain dan belajar yang nyaman bagi anak-anak.',
                    },
                  ].map((item) => (
                    <div key={item.letter} className="flex items-start gap-3">
                      <span className="font-display text-2xl sm:text-[26px] font-extrabold leading-none text-[#F06418] shrink-0 w-5 text-center mt-0.5">
                        {item.letter}
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-xs sm:text-sm font-extrabold text-[#0F4C36]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs sm:text-[13px] text-[#436152] leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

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

      {/* Visi & Misi Section */}
      <section id="visi-misi" className="relative py-14 sm:py-24 bg-[#0F4C36] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-6">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight tracking-tight">
                Transparansi Lingkungan &amp;{' '}
                <span className="font-serifItalic italic font-normal text-[#A3D929]">
                  Kemandirian Warga
                </span>{' '}
                Bumi Hade.
              </h2>

              <div className="space-y-2.5">
                <h3 className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#A3D929]">
                  Visi Bumi Hade
                </h3>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed text-justify">
                  Menjadikan Bumi Hade sebagai pelopor kawasan mandiri sampah yang Hijau, Asri,
                  Damai, dan Endah, berbasis budaya memilah dari rumah, ekonomi sirkular, serta
                  pendidikan lingkungan sejak dini.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#A3D929] mb-3">
                Misi Bumi Hade
              </p>

              <div className="divide-y divide-white/15 border-t border-b border-white/15">
                {MISSIONS.map((mission) => {
                  const Icon = mission.icon;
                  return (
                    <div key={mission.number} className="py-5 sm:py-6 flex items-start gap-4 sm:gap-6 group">
                      <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#A3D929]/85 group-hover:text-[#F06418] transition-colors shrink-0 w-9 sm:w-11 pt-0.5 tabular-nums">
                        {mission.number}
                      </span>

                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-[#A3D929] shrink-0" />
                          <h4 className="font-display text-base sm:text-xl font-bold text-white leading-snug">
                            {mission.title}
                          </h4>
                        </div>
                        <p className="text-xs sm:text-[15px] text-white/75 leading-relaxed">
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

      {/* Cara Kerja */}
      <section id="cara-kerja" className="py-10 sm:py-24 bg-[#FAF7E8] border-y border-[#D6DFC8]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex flex-row items-end justify-between gap-3 mb-6 sm:mb-10 max-w-5xl mx-auto">
            <div>
              <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-[#F06418]">
                Cara Kerja
              </span>
              <h2 className="font-display text-xl sm:text-4xl font-extrabold text-[#0F4C36] mt-0.5 sm:mt-1">
                5 Langkah Kelola{' '}
                <span className="font-serifItalic italic font-normal text-[#F06418]">SakuBumi</span>
              </h2>
            </div>
            <p className="text-[9px] sm:text-sm font-semibold uppercase tracking-wide text-[#577364] max-w-[140px] sm:max-w-xs text-right">
              Dari pilah sampah di rumah hingga kas &amp; tabungan warga tercatat rapi.
            </p>
          </div>

          <CaraKerjaInfografis steps={STEPS} />
        </div>
      </section>

      {/* Final CTA Banner */}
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
              Pantau Tabungan Warga &amp; Kas Bumi Hade Sekarang
            </h2>
            <p className="mt-2 sm:mt-4 text-[11px] sm:text-base font-medium text-white/90 max-w-2xl">
              Warga dapat login ke Portal Warga untuk melihat saldo tabungan pribadi dan memesan hasil
              panen, sementara pengurus mengelola seluruh transaksi harian dalam satu dashboard.
            </p>

            <div className="mt-4 sm:mt-8 flex flex-row flex-wrap items-center justify-start gap-2 sm:gap-3.5">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#A3D929] text-[#0F4C36] font-extrabold text-xs sm:text-base transition-all"
                >
                  <span>{dashboardLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="btn-lime-glossy inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#A3D929] text-[#0F4C36] font-extrabold text-xs sm:text-base transition-all"
                  >
                    <span>Daftar Akun Warga</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white/95 hover:bg-white text-[#0F4C36] font-semibold text-xs sm:text-base transition-colors"
                  >
                    <span>Masuk Akun</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <img
          src="/bh%20nunjuk.png"
          alt="Ilustrasi Bumi Hade"
          className="pointer-events-none select-none absolute right-0 sm:right-4 lg:right-8 bottom-0 h-[88%] sm:h-[95%] lg:h-[100%] max-h-[240px] sm:max-h-[340px] lg:max-h-[430px] w-auto object-contain object-bottom mix-blend-multiply"
        />
      </section>

      {/* Footer */}
      <footer className="bg-[#0F4C36] text-white py-8 sm:py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-4 gap-4 sm:gap-8 pb-6 sm:pb-8 border-b border-white/10">
            <div className="col-span-2 space-y-2 sm:space-y-3">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <BrandMark />
                <span className="font-display text-base sm:text-xl font-extrabold text-white">
                  Saku<span className="text-[#F06418]">Bumi</span>
                </span>
              </div>
              <p className="text-[10px] sm:text-sm text-white/65 max-w-sm leading-snug sm:leading-relaxed">
                Sistem Manajemen Terpadu Milik Bumi Hade RW 11 — Buruan SAE, Bank Sampah, Rumah Maggot, dan
                Manajemen Kas Warga. Didukung oleh Digitech University.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-xs sm:text-sm text-white mb-2 sm:mb-3">Navigasi</h4>
              <ul className="space-y-1.5 sm:space-y-2 text-[10px] sm:text-sm text-white/65">
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="hover:text-[#A3D929] transition-colors">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-sm text-white mb-3">Akses Cepat</h4>
              <ul className="space-y-2 text-sm text-white/65">
                <li>
                  <Link to="/login" className="hover:text-[#A3D929] transition-colors">
                    Masuk Akun
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#A3D929] transition-colors">
                    Daftar Akun Warga
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
            <p>&copy; {new Date().getFullYear()} SakuBumi — Milik Bumi Hade RW 11. Didukung oleh Digitech University.</p>
            <p>Sistem Manajemen Terpadu Warga &amp; Lingkungan</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
