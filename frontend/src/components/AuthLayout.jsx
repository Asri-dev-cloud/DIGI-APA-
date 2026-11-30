import { motion, AnimatePresence } from 'framer-motion';
import DigiMascot from './DigiMascot';
import { useIsDesktop } from '../hooks/useIsDesktop';
import g1Bg from '../../g1.png';
import logoDigitech from '../assets/logo-digitech.png';

const MODE_SPOTLIGHT = {
  signup: 'Daftar 1 menit, langsung kelola kas, hutang piutang, dan laporan keuangan UMKM.',
  signin: 'Masuk untuk pantau saldo multi-dompet, transaksi nota, dan laporan laba rugi toko.',
  recovery: 'Lupa kata sandi? Pulihkan cepat lewat kode verifikasi ke email Anda.',
};

export default function AuthLayout({
  authMode,
  isPasswordFocused = false,
  showPassword = false,
  children,
}) {
  const isDesktop = useIsDesktop();
  const spotlightText = MODE_SPOTLIGHT[authMode] || MODE_SPOTLIGHT.signup;

  if (!isDesktop) {
    return (
      <div className="min-h-screen w-full bg-digi-canvas flex items-center justify-center sm:p-6">
        <motion.main
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="w-full min-h-screen sm:min-h-0 sm:max-w-[420px] bg-[#FDFBF7] sm:rounded-[34px] sm:border-2 sm:border-[#1A1A1A] sm:shadow-[0_24px_60px_-15px_rgba(26,26,26,0.22)] overflow-hidden flex flex-col"
        >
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

            <div className="pt-4 border-t border-[#ECE4D8] flex items-center justify-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white p-1.5 border border-[#1A1A1A]/15 shadow-sm flex items-center justify-center shrink-0">
                <img
                  src={logoDigitech}
                  alt="Logo Digitech"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="leading-tight">
                <span className="block text-[10px] font-medium text-[#7A746B]">
                  Didukung oleh
                </span>
                <span className="block text-xs font-bold text-[#1A1A1A]">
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
    <div className="min-h-screen w-full flex bg-[#FDFBF7]">
      {/* Left Panel (g1.png Background + Logo Digitech) */}
      <section className="flex-1 min-w-0 relative overflow-hidden border-r-2 border-[#1A1A1A] flex flex-col justify-between p-10 xl:p-12 text-white">
        <img
          src={g1Bg}
          alt="Kolase UMKM KasUs"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14100C]/90 via-[#14100C]/40 to-[#14100C]/60" />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-white/95 p-2 border-2 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] flex items-center justify-center shrink-0">
            <img
              src={logoDigitech}
              alt="Logo Digitech"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-[#FDFBF7] block leading-tight">
              KasUs
            </span>
            <span className="text-xs text-[#FFF3E8]/85 font-medium">
              Didukung oleh Digitech
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={`left-caption-${authMode}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="space-y-3"
            >
              <h1 className="font-display text-4xl xl:text-[46px] font-bold leading-[1.12] tracking-tight text-[#FDFBF7] drop-shadow-sm">
                Manajemen Kas &amp; Keuangan UMKM Indonesia.
              </h1>

              <p className="text-sm xl:text-[15px] text-[#FFF3E8]/90 leading-relaxed max-w-lg">
                {spotlightText}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="pt-4 border-t border-white/20 text-xs font-semibold text-white/75">
            © 2026 KasUs
          </div>
        </div>
      </section>

      {/* Right Panel (KasUs Form) */}
      <main className="w-[420px] xl:w-[440px] shrink-0 min-h-screen bg-[#FDFBF7] flex flex-col overflow-y-auto">
        <DigiMascot
          state={authMode}
          isPasswordFocused={isPasswordFocused}
          showPassword={showPassword}
        />

        <div className="flex-1 px-8 pb-10 pt-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={`desktop-right-${authMode}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="w-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
