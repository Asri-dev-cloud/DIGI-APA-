import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LogOut,
  ShieldCheck,
  Sparkles,
  Layers,
  TrendingUp,
  RefreshCw,
  Key,
  CheckCircle2,
  LayoutDashboard,
  FolderKanban,
  Wallet,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useIsDesktop } from '../hooks/useIsDesktop';

const SAMPLE_KARYA = [
  {
    id: 1,
    title: 'Template Katalog Instagram UMKM Kuliner',
    category: 'Desain Sosial Media',
    downloads: 142,
    status: 'Aktif',
  },
  {
    id: 2,
    title: 'Kit Nota & Invoice Otomatis Excel',
    category: 'Produktivitas Usaha',
    downloads: 118,
    status: 'Aktif',
  },
  {
    id: 3,
    title: 'Paket Stiker Kemasan Kopi Nusantara',
    category: 'Ilustrasi & Cetak',
    downloads: 88,
    status: 'Review',
  },
];

function MiniMascotAvatar() {
  return (
    <div className="w-12 h-12 rounded-2xl bg-[#FDFBF7] border-2 border-[#1A1A1A] flex items-center justify-center shrink-0">
      <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill="#FF6B00" />
        <ellipse cx="19" cy="21" rx="4.2" ry="5.5" fill="#FFFFFF" />
        <ellipse cx="29" cy="21" rx="4.2" ry="5.5" fill="#FFFFFF" />
        <circle cx="19.5" cy="21.5" r="2" fill="#1A1A1A" />
        <circle cx="28.5" cy="21.5" r="2" fill="#1A1A1A" />
        <path
          d="M 18 30 Q 24 35 30 30"
          fill="none"
          stroke="#1A1A1A"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default function DashboardPage() {
  const { user, token, sessionInfo, logout, verifySession } = useAuth();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [activeNav, setActiveNav] = useState('overview');

  const handleLogout = () => {
    logout();
    toast.success('Anda telah keluar dari akun Digi Karya.');
    navigate('/login', { replace: true });
  };

  const handleVerifySession = async () => {
    setIsRefreshing(true);
    const valid = await verifySession();
    setIsRefreshing(false);
    if (valid) {
      toast.success('Sesi JWT terverifikasi aktif oleh server!');
    } else {
      toast.error('Sesi tidak valid atau telah berakhir.');
      navigate('/login', { replace: true });
    }
  };

  const maskedToken = token
    ? `${token.slice(0, 22)}...${token.slice(-14)}`
    : '';

  const jwtCard = (
    <div className="rounded-2xl bg-white border-[1.5px] border-[#1A1A1A] p-5 space-y-3.5 shadow-[4px_4px_0px_#1A1A1A]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
          <h2 className="font-display font-bold text-[16px] text-[#1A1A1A]">
            Sesi JWT Aktif
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold px-2.5 py-0.5">
          <CheckCircle2 className="w-3 h-3" />
          Terverifikasi
        </span>
      </div>

      <div className="text-xs text-[#5C5750] space-y-2">
        <div className="flex justify-between gap-3">
          <span>ID Pengguna:</span>
          <span className="font-mono text-[#1A1A1A]">
            {user?.id ? `${user.id.slice(0, 12)}...` : '-'}
          </span>
        </div>
        <div className="flex justify-between gap-3">
          <span>Email Terdaftar:</span>
          <span className="font-semibold text-[#1A1A1A] truncate">{user?.email}</span>
        </div>
        {sessionInfo?.expiresAt && (
          <div className="flex justify-between gap-3">
            <span>Berakhir pada:</span>
            <span className="font-medium text-[#1A1A1A]">
              {new Date(sessionInfo.expiresAt).toLocaleString('id-ID')}
            </span>
          </div>
        )}
      </div>

      <div className="pt-2.5 border-t border-[#ECE6DC] flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowToken((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A1A1A] hover:text-[#FF6B00] transition-colors cursor-pointer"
        >
          <Key className="w-3.5 h-3.5" />
          <span>{showToken ? 'Sembunyikan Token' : 'Lihat JWT Token'}</span>
        </button>

        <button
          type="button"
          onClick={handleVerifySession}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF6B00] hover:text-[#1A1A1A] transition-colors cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          <span>Uji Sesi ke Server</span>
        </button>
      </div>

      {showToken && (
        <div className="rounded-xl bg-[#F9F6F0] border border-[#1A1A1A]/20 p-2.5 font-mono text-[11px] break-all text-[#1A1A1A]">
          {maskedToken}
        </div>
      )}
    </div>
  );

  // ================= MOBILE & TABLET DASHBOARD (< 1024px) =================
  if (!isDesktop) {
    return (
      <div className="min-h-screen w-full bg-digi-canvas flex items-center justify-center sm:p-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="w-full min-h-screen sm:min-h-0 sm:max-w-[460px] bg-[#FDFBF7] sm:rounded-[34px] sm:border-2 sm:border-[#1A1A1A] sm:shadow-[0_24px_60px_-15px_rgba(26,26,26,0.22)] overflow-hidden flex flex-col"
        >
          <div className="relative bg-gradient-to-b from-[#FF7A1A] to-[#FF6B00] px-6 pt-7 pb-10 text-white">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-display text-2xl font-bold tracking-tight">
                  Digi Karya
                </span>
                <p className="text-xs text-white/85 font-medium">
                  Studio Kreator • Halaman Terlindungi
                </p>
              </div>
              <motion.button
                type="button"
                onClick={handleLogout}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1A1A] hover:bg-black text-white text-xs font-bold px-3.5 py-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </motion.button>
            </div>

            <div className="mt-5 flex items-center gap-3.5 bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl p-3.5">
              <MiniMascotAvatar />
              <div className="min-w-0">
                <p className="text-xs text-white/85 font-medium">Halo, Kreator!</p>
                <h1 className="font-display text-lg font-bold truncate">
                  {user?.name || 'Kreator Digi Karya'}
                </h1>
                <p className="text-xs text-white/90 truncate">{user?.email}</p>
              </div>
            </div>

            <svg
              viewBox="0 0 460 28"
              preserveAspectRatio="none"
              className="absolute bottom-0 left-0 w-full h-7"
            >
              <path d="M0,0 Q230,36 460,0 L460,28 L0,28 Z" fill="#FDFBF7" />
            </svg>
          </div>

          <div className="p-6 space-y-5 flex-1">
            {jwtCard}

            <div className="grid grid-cols-2 gap-3">
              <motion.div
                whileHover={{ y: -2 }}
                className="rounded-2xl bg-white border-[1.5px] border-[#1A1A1A] p-4"
              >
                <div className="w-8 h-8 rounded-xl bg-[#FFF1E6] text-[#FF6B00] flex items-center justify-center mb-2.5">
                  <Layers className="w-4 h-4" />
                </div>
                <p className="text-xs text-[#6F6A63] font-medium">Karya Digital</p>
                <p className="font-display text-2xl font-bold text-[#1A1A1A] mt-0.5">
                  12
                </p>
              </motion.div>

              <motion.div
                whileHover={{ y: -2 }}
                className="rounded-2xl bg-white border-[1.5px] border-[#1A1A1A] p-4"
              >
                <div className="w-8 h-8 rounded-xl bg-[#FFF1E6] text-[#FF6B00] flex items-center justify-center mb-2.5">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <p className="text-xs text-[#6F6A63] font-medium">Unduhan UMKM</p>
                <p className="font-display text-2xl font-bold text-[#1A1A1A] mt-0.5">
                  348
                </p>
              </motion.div>
            </div>

            <motion.button
              type="button"
              onClick={() =>
                toast.success('Siap! Studio Digi Karya Anda siap digunakan untuk berkarya.')
              }
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.98 }}
              className="w-full rounded-[14px] bg-[#FF6B00] hover:bg-[#E85D00] text-white font-display font-semibold text-[16px] py-3.5 shadow-[0_6px_18px_-4px_rgba(255,107,0,0.5)] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Mulai Buat Karya Baru</span>
            </motion.button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ================= DESKTOP WIDE STUDIO DASHBOARD (>= 1024px) =================
  const sidebarItems = [
    { id: 'overview', label: 'Ringkasan Studio', icon: LayoutDashboard },
    { id: 'works', label: 'Karya Digital', icon: FolderKanban },
    { id: 'security', label: 'Keamanan JWT', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen w-full bg-[#FDFBF7] flex">
      {/* Left Desktop Sidebar */}
      <aside className="w-72 shrink-0 bg-[#FF6B00] text-white border-r-2 border-[#1A1A1A] p-6 flex flex-col justify-between">
        <div className="space-y-8">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <MiniMascotAvatar />
            <div>
              <span className="font-display text-2xl font-bold tracking-tight block leading-none">
                Digi Karya
              </span>
              <span className="text-xs text-[#FFF3E8] font-medium">
                Studio Kreator
              </span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="space-y-2" aria-label="Menu Dashboard">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#FDFBF7] text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A]'
                      : 'text-[#FFF3E8] hover:bg-white/15 border-2 border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Logout */}
        <div className="space-y-3 pt-6 border-t border-white/25">
          <div className="rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#FFF3E8] font-semibold">
              Akun Aktif
            </p>
            <p className="font-display font-bold text-base truncate mt-0.5">
              {user?.name || 'Kreator Digi Karya'}
            </p>
            <p className="text-xs text-[#FFF3E8]/90 truncate">{user?.email}</p>
          </div>

          <motion.button
            type="button"
            onClick={handleLogout}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1A1A1A] hover:bg-black text-white text-sm font-bold py-3 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </motion.button>
        </div>
      </aside>

      {/* Main Desktop Content */}
      <main className="flex-1 bg-digi-canvas p-8 xl:p-10 overflow-y-auto">
        <div className="max-w-5xl mx-auto space-y-7">
          {/* Top Header */}
          <header className="flex flex-wrap items-center justify-between gap-4 bg-[#FDFBF7] border-2 border-[#1A1A1A] rounded-[26px] p-6 shadow-[6px_6px_0px_#1A1A1A]">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                <Sparkles className="w-3.5 h-3.5" />
                Halaman Terlindungi • JWT Terverifikasi
              </span>
              <h1 className="font-display text-3xl font-bold text-[#1A1A1A] mt-1">
                Selamat datang, {user?.name || 'Kreator'}!
              </h1>
              <p className="text-sm text-[#5C5750] mt-0.5">
                Kelola karya digital UMKM dan pantau status sesi akun Anda di sini.
              </p>
            </div>

            <motion.button
              type="button"
              onClick={() =>
                toast.success('Siap! Studio Digi Karya Anda siap digunakan untuk berkarya.')
              }
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="rounded-2xl bg-[#FF6B00] hover:bg-[#E85D00] text-white font-display font-semibold text-base px-5 py-3.5 border-2 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Mulai Buat Karya Baru</span>
            </motion.button>
          </header>

          {/* 4 Metric Cards Row */}
          {activeNav === 'overview' && (
            <section className="grid grid-cols-4 gap-4">
              {[
                { label: 'Karya Digital', value: '12', icon: Layers, accent: 'bg-[#FFF1E6] text-[#FF6B00]' },
                { label: 'Unduhan UMKM', value: '348', icon: TrendingUp, accent: 'bg-[#FFF1E6] text-[#FF6B00]' },
                { label: 'Estimasi Omzet', value: 'Rp 4,8 jt', icon: Wallet, accent: 'bg-[#DCFCE7] text-[#15803D]' },
                { label: 'Rating Kreator', value: '4.9 ★', icon: Star, accent: 'bg-[#FEF3C7] text-[#D97706]' },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <motion.div
                    key={stat.label}
                    whileHover={{ y: -3 }}
                    className="rounded-2xl bg-white border-[1.5px] border-[#1A1A1A] p-5 shadow-[4px_4px_0px_#1A1A1A]"
                  >
                    <div className={`w-10 h-10 rounded-xl ${stat.accent} flex items-center justify-center mb-3`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <p className="text-xs text-[#6F6A63] font-semibold">{stat.label}</p>
                    <p className="font-display text-2xl font-bold text-[#1A1A1A] mt-0.5">
                      {stat.value}
                    </p>
                  </motion.div>
                );
              })}
            </section>
          )}

          {/* 2-Column Main Grid */}
          <section className="grid grid-cols-12 gap-6 items-start">
            {/* Karya List */}
            {(activeNav === 'overview' || activeNav === 'works') && (
              <div
                className={`${
                  activeNav === 'works' ? 'col-span-12' : 'col-span-7'
                } rounded-2xl bg-white border-[1.5px] border-[#1A1A1A] p-6 shadow-[4px_4px_0px_#1A1A1A] space-y-4`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#1A1A1A]">
                    Karya Digital Terbaru
                  </h2>
                  <span className="text-xs font-semibold text-[#6F6A63]">
                    {SAMPLE_KARYA.length} item aktif
                  </span>
                </div>

                <div className="divide-y divide-[#ECE6DC]">
                  {SAMPLE_KARYA.map((item) => (
                    <div
                      key={item.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#1A1A1A] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#6F6A63] mt-0.5">
                          {item.category} • {item.downloads} unduhan
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.status === 'Aktif'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* JWT Session Inspector */}
            {(activeNav === 'overview' || activeNav === 'security') && (
              <div className={activeNav === 'security' ? 'col-span-12 max-w-xl' : 'col-span-5'}>
                {jwtCard}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
