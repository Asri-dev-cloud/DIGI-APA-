import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import DigiMascot from './MaskotDigi';
import { useIsDesktop } from '../hooks/gunakanLayarDesktop';
import g1Bg from '../assets/g1.jpg';
import logoDigitech from '../assets/logo-digitech.png';

const SLIDES = [
  {
    title: 'Didukung oleh Digitech',
    subtitle: 'Manajemen Kas & Keuangan UMKM',
  },
  {
    title: 'Multi-Dompet & Nota',
    subtitle: 'Pantau arus kas & transaksi harian toko',
  },
  {
    title: 'Laporan Laba Rugi',
    subtitle: 'Ringkas, rapi, dan aman untuk usaha Anda',
  },
];

export default function AuthLayout({
  authMode,
  isPasswordFocused = false,
  showPassword = false,
  children,
}) {
  const isDesktop = useIsDesktop();
  const clipId = useId().replace(/:/g, '');
  const [slideIndex, setSlideIndex] = useState(0);
  const currentSlide = SLIDES[slideIndex];

  const handlePrevSlide = () => {
    setSlideIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const handleNextSlide = () => {
    setSlideIndex((prev) => (prev + 1) % SLIDES.length);
  };

  if (!isDesktop) {
    return (
      <div className="min-h-screen w-full bg-digi-canvas flex items-center justify-center sm:p-6">
        <motion.main
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="relative w-full min-h-screen sm:min-h-0 sm:max-w-[420px] bg-[#FAF7E8] sm:rounded-[34px] sm:border-2 sm:border-[#0F4C36] sm:shadow-[0_24px_60px_-15px_rgba(15,76,54,0.22)] overflow-hidden flex flex-col"
        >
          <Link
            to="/"
            className="group absolute top-4 left-4 z-30 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0F4C36]/75 backdrop-blur-md border border-white/25 text-xs font-semibold text-white overflow-hidden shadow-md transition-colors hover:border-[#F06418]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-4 -left-4 w-8 h-8 rounded-full bg-[#F06418] transition-transform duration-500 ease-out group-hover:scale-[6]"
            />
            <ArrowLeft className="relative z-10 w-3.5 h-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
            <span className="relative z-10">Beranda</span>
          </Link>

          <DigiMascot
            state={authMode}
            isPasswordFocused={isPasswordFocused}
            showPassword={showPassword}
          />

          <div className="flex-1 px-7 pb-6 pt-1 flex flex-col justify-between gap-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={`mobile-${authMode}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="w-full"
              >
                {children}
              </motion.div>
            </AnimatePresence>

            <div className="pt-4 border-t border-[#D6DFC8] flex items-center justify-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white p-1.5 border border-[#0F4C36]/15 shadow-sm flex items-center justify-center shrink-0">
                <img
                  src={logoDigitech}
                  alt="Logo Digitech"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="leading-tight">
                <span className="block text-[10px] font-medium text-[#577364]">
                  Didukung oleh
                </span>
                <span className="block text-xs font-bold text-[#0F4C36]">
                  Digitech
                </span>
              </div>
            </div>
          </div>
        </motion.main>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-[#FAF7E8] p-4 lg:p-6 overflow-hidden flex items-stretch">
      {/* SVG ClipPath for slanted right edge with smooth rounded corners */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <clipPath id={`authLeftBoxClip-${clipId}`} clipPathUnits="objectBoundingBox">
            <path d="M 0 0.036 Q 0 0, 0.04 0 L 0.955 0 Q 0.994 0, 0.988 0.038 L 0.944 0.962 Q 0.938 1, 0.896 1 L 0.04 1 Q 0 1, 0 0.964 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Unified Full-Viewport Split */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="w-full h-full flex items-stretch"
      >
        {/* Left Slanted Visual Panel */}
        <section
          style={{ clipPath: `url(#authLeftBoxClip-${clipId})` }}
          className="relative z-10 flex-1 min-w-0 h-full overflow-hidden flex flex-col justify-between pt-7 pb-7 pl-7 pr-10 xl:pt-8 xl:pb-8 xl:pl-8 xl:pr-12 text-white"
        >
          <img
            src={g1Bg}
            alt="Kolase UMKM SAKUBUMI"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#0F4C36]/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F4C36]/92 via-[#0F4C36]/25 to-[#0F4C36]/65" />

          {/* Top Bar inside Left Image */}
          <div className="relative z-10 flex items-center justify-between gap-4 pr-2">
            <Link
              to="/"
              className="group relative inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0F4C36]/55 backdrop-blur-md border border-white/25 text-xs font-semibold text-white overflow-hidden shadow-[0_6px_18px_-4px_rgba(15,76,54,0.45)] transition-colors hover:border-[#F06418]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-5 -left-5 w-10 h-10 rounded-full bg-[#F06418] transition-transform duration-500 ease-out group-hover:scale-[7]"
              />
              <ArrowLeft className="relative z-10 w-3.5 h-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
              <span className="relative z-10">Kembali ke Beranda</span>
            </Link>
            <span className="text-xs font-medium text-white/70">
              © 2026 SAKUBUMI
            </span>
          </div>

          {/* Bottom Bar inside Left Image (Avatar/Logo + Arrow Controls) */}
          <div className="relative z-10 flex items-end justify-between gap-4 pr-8 xl:pr-10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-white p-1.5 shadow-md flex items-center justify-center shrink-0">
                <img
                  src={logoDigitech}
                  alt="Logo Digitech"
                  className="w-full h-full object-contain"
                />
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={`slide-${slideIndex}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="min-w-0"
                >
                  <p className="text-sm font-bold text-white leading-tight truncate">
                    {currentSlide.title}
                  </p>
                  <p className="text-xs text-white/80 leading-snug truncate">
                    {currentSlide.subtitle}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrevSlide}
                aria-label="Slide sebelumnya"
                className="w-9 h-9 rounded-full border border-white/40 bg-black/35 backdrop-blur-md hover:bg-black/55 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextSlide}
                aria-label="Slide berikutnya"
                className="w-9 h-9 rounded-full border border-white/40 bg-black/35 backdrop-blur-md hover:bg-black/55 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Right Form Panel: DigiMascot fixed on top, only the form scrolls */}
        <main className="relative z-0 w-[430px] xl:w-[450px] shrink-0 -ml-7 h-full bg-[#FAF7E8] rounded-r-[24px] overflow-hidden flex flex-col">
          <div className="shrink-0 pl-4">
            <DigiMascot
              state={authMode}
              isPasswordFocused={isPasswordFocused}
              showPassword={showPassword}
              showCurvedHeader={false}
            />
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pl-10 pr-6 xl:pl-11 xl:pr-7 pb-6 pt-1">
            <div className="w-full max-w-[340px] mx-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`desktop-right-${authMode}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="w-full"
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </main>
      </motion.div>
    </div>
  );
}
