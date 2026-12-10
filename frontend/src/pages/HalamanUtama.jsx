import { useState } from 'react';
import { Link } from 'react-router-dom';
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

const NAV_LINKS = [
  { href: '#tentang', label: 'Tentang Bumi Hade' },
  { href: '#program', label: 'Program Utama' },
  { href: '#visi-misi', label: 'Visi & Misi' },
  { href: '#cara-kerja', label: 'Cara Kerja' },
];

const FEATURE_STRIP = [
  'Buruan SAE / Hade',
  'Bank Sampah Terpilah',
  'Rumah Maggot',
  'POS Hasil Panen',
  'Manajemen Kas & Pesanan',
  'Portal Cek Tabungan Warga',
];

const PROGRAMS = [
  {
    title: 'Buruan SAE & POS Panen',
    image: '/ilustrasi-buruan-sae.png',
    badge: 'Ketahanan Pangan',
    description:
      'Kebun terpadu penghasil sayuran hidroponik, buah, dan perikanan lele segar yang langsung dicatat penjualannya melalui kasir POS Buruan Hade.',
  },
  {
    title: 'Bank Sampah Bumi Hade',
    image: '/ilustrasi-bank-sampah.png',
    badge: '33 Kode Resmi',
    description:
      'Tabungan murni warga dari penyetoran sampah anorganik terpilah (plastik, kertas, logam, kaca, jelantah, hingga donasi B3) yang transparan dan bisa dicek langsung oleh warga.',
  },
  {
    title: 'Rumah Maggot & Ekonomi Sirkular',
    image: '/ilustrasi-rumah-maggot.png',
    badge: 'Pengolahan Organik',
    description:
      'Pengolahan sampah organik menjadi pakan bernutrisi untuk budidaya ikan dan ternak Bumi Hade sehingga biaya operasional kebun lebih efisien.',
  },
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
    title: 'Kelola Data Warga & Pengurus',
    description:
      'Admin mendaftarkan warga (kode BH-XXX), kontak relasi, dan mengatur hak akses modul untuk Pendamping Admin.',
  },
  {
    step: '02',
    title: 'Atur Dompet & Harga Sampah',
    description:
      'Siapkan dompet kas bendahara, kasir POS, rekening bank, produk panen, dan 33 kategori harga Bank Sampah.',
  },
  {
    step: '03',
    title: 'Catat Panen, Pesanan & Setoran',
    description:
      'Input penjualan panen di kasir POS, catat pesanan pre-order, atau timbang setoran sampah warga langsung dari lapangan.',
  },
  {
    step: '04',
    title: 'Pencairan & Penjualan Pengepul',
    description:
      'Warga dapat mencairkan tabungan Bank Sampah secara resmi dan pengurus mencatat hasil penjualan sampah ke pengepul.',
  },
  {
    step: '05',
    title: 'Pantau Laporan & Cek Saldo',
    description:
      'Pengurus memantau arus kas & laba rugi real-time, sementara warga dapat mengecek saldo tabungan secara mandiri.',
  },
];

function BrandMark() {
  return (
    <div className="w-9 h-9 rounded-xl bg-white border border-[#D6DFC8] p-1 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
      <img src="/bh%201.png" alt="Bumi Hade" className="w-full h-full object-contain" />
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
                Bumi Hade
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6F877A]">
                Buruan SAE &amp; Bank Sampah
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#345243]">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} className="hover:text-[#F06418] transition-colors">
                {item.label}
              </a>
            ))}
            <Link to="/cek-tabungan" className="text-[#0F4C36] font-bold hover:text-[#F06418] transition-colors">
              Cek Tabungan Warga
            </Link>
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
              <Link
                to="/cek-tabungan"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-bold text-[#0F4C36] bg-[#EBF5D6]"
              >
                Portal Cek Tabungan Warga
              </Link>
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
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF5D6] text-[#0F4C36] text-xs font-extrabold mb-4">
                <Sprout className="w-3.5 h-3.5" />
                Sistem Terpadu Bumi Hade
              </span>
              <h1 className="font-display text-2xl sm:text-5xl lg:text-[50px] font-extrabold tracking-tight text-[#0F4C36] leading-[1.12]">
                Semua Urusan Lingkungan Bumi Hade,{' '}
                <span className="text-[#F06418]">Beres di Sini.</span>
              </h1>

              <p className="mt-3 sm:mt-5 text-xs sm:text-lg text-[#436152] max-w-xl leading-relaxed">
                <strong>Bumi Hade</strong> menyatukan pencatatan kas &amp; pesanan, kasir penjualan
                hasil panen Buruan Hade, serta tabungan Bank Sampah warga dalam satu ekosistem
                digital yang rapi dan terpisah dananya.
              </p>

              <div className="mt-5 sm:mt-8 flex flex-row flex-wrap items-center justify-start gap-2.5 sm:gap-3.5">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#0F4C36] hover:bg-[#146346] text-white font-semibold text-sm sm:text-base transition-all"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#A3D929] hover:bg-[#93C91E] text-[#0F4C36] font-extrabold text-sm sm:text-base transition-all shadow-sm"
                    >
                      <span>Masuk Pengurus</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/cek-tabungan"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-[#EFEAD2] text-[#0F4C36] border border-[#D6DFC8] font-bold text-sm sm:text-base transition-all"
                    >
                      <Recycle className="w-4 h-4" />
                      <span>Cek Tabungan Warga</span>
                    </Link>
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
          <div className="grid grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center">
            <div className="col-span-12 lg:col-span-5 relative flex items-center justify-center py-2 lg:py-0">
              <div className="pointer-events-none absolute -bottom-2 w-48 sm:w-64 h-5 sm:h-6 rounded-full bg-[#0F4C36]/10 blur-md" />
              <img
                src="/bh%20pegawai.png"
                alt="Pengurus Bumi Hade"
                className="relative z-10 w-full max-w-[260px] sm:max-w-[360px] lg:max-w-[460px] h-auto object-contain select-none"
              />
            </div>

            <div className="col-span-12 lg:col-span-7 space-y-4 sm:space-y-6">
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
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#D6DFC8] space-y-2.5">
                <p className="font-display text-sm font-extrabold text-[#0F4C36]">
                  Makna Nama &ldquo;Bumi HADE&rdquo;
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#436152]">
                  <li>
                    <strong className="text-[#0F4C36]">BUMI (Budaya Memilah):</strong> Menjadikan pemilahan sampah dari rumah sebagai kunci utama pengolahan lingkungan yang efektif.
                  </li>
                  <li>
                    <strong className="text-[#0F4C36]">H — Hijau:</strong> Menghidupkan ruang terbuka dan ketahanan pangan melalui Buruan Sae dan kebun anggur.
                  </li>
                  <li>
                    <strong className="text-[#0F4C36]">A — Asri:</strong> Menciptakan lingkungan pemukiman yang bersih, sehat, dan bebas dari tumpukan maupun asap pembakaran sampah.
                  </li>
                  <li>
                    <strong className="text-[#0F4C36]">D — Damai:</strong> Membangun keharmonisan dan semangat gotong royong antarwarga dalam menjaga rumah bersama.
                  </li>
                  <li>
                    <strong className="text-[#0F4C36]">E — Endah (Indah):</strong> Mewujudkan kawasan yang tertata rapi sekaligus menjadi ruang bermain dan belajar yang nyaman bagi anak-anak.
                  </li>
                </ul>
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

      {/* Program Utama Bumi Hade: Buruan SAE, Bank Sampah, Rumah Maggot */}
      <section id="program" className="py-12 sm:py-20 bg-white border-b border-[#D6DFC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#F06418]">
              Unit Kegiatan Warga
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#0F4C36] mt-1">
              3 Program Utama Bumi Hade
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PROGRAMS.map((prog) => (
              <div
                key={prog.title}
                className="rounded-3xl bg-[#FAF7E8] border border-[#D6DFC8] p-6 flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="h-48 flex items-center justify-center mb-4 bg-white rounded-2xl p-4 border border-[#E2E6D8]">
                    <img src={prog.image} alt={prog.title} className="max-h-full w-auto object-contain" />
                  </div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#A3D929] text-[#0F4C36] text-[11px] font-extrabold mb-2">
                    {prog.badge}
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-[#0F4C36] mb-2">{prog.title}</h3>
                  <p className="text-sm text-[#436152] leading-relaxed">{prog.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Visi & Misi Section */}
      <section id="visi-misi" className="relative py-14 sm:py-24 bg-[#0F4C36] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 text-[#A3D929] text-xs font-extrabold uppercase tracking-widest">
                <span className="w-2 h-2 rounded-full bg-[#F06418]" />
                <span>4 Pilar Sistem</span>
              </div>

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
                Alur Operasional{' '}
                <span className="font-serifItalic italic font-normal text-[#F06418]">5 Langkah</span>
              </h2>
            </div>
            <p className="text-[9px] sm:text-sm font-semibold uppercase tracking-wide text-[#577364] max-w-[140px] sm:max-w-xs text-right">
              Mudah digunakan pengurus di kebun, gudang bank sampah, maupun posko.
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
              Warga dapat langsung mengecek saldo Bank Sampah dengan Kode Warga, dan pengurus dapat
              mengelola seluruh transaksi harian dalam satu dashboard.
            </p>

            <div className="mt-4 sm:mt-8 flex flex-row flex-wrap items-center justify-start gap-2 sm:gap-3.5">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#A3D929] text-[#0F4C36] font-extrabold text-xs sm:text-base transition-all"
                >
                  <span>Buka Dashboard Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/cek-tabungan"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#A3D929] text-[#0F4C36] font-extrabold text-xs sm:text-base transition-all"
                  >
                    <Recycle className="w-4 h-4" />
                    <span>Cek Tabungan Warga</span>
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white/95 hover:bg-white text-[#0F4C36] font-semibold text-xs sm:text-base transition-colors"
                  >
                    <span>Masuk Pengurus</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <img
          src="/nunjuk.png"
          alt="Ilustrasi Bumi Hade"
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
                <span className="font-display text-base sm:text-xl font-extrabold">Bumi Hade</span>
              </div>
              <p className="text-[10px] sm:text-sm text-white/65 max-w-sm leading-snug sm:leading-relaxed">
                Sistem Manajemen Terpadu Bumi Hade — Buruan SAE, Bank Sampah, Rumah Maggot, dan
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
                  <Link to="/cek-tabungan" className="hover:text-[#A3D929] transition-colors">
                    Cek Tabungan Warga
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#A3D929] transition-colors">
                    Masuk Pengurus
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#A3D929] transition-colors">
                    Daftar Akun
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
            <p>&copy; {new Date().getFullYear()} Bumi Hade — Didukung oleh Digitech University.</p>
            <p>Sistem Manajemen Terpadu Warga &amp; Lingkungan</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
