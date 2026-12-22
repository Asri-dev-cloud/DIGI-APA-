import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  ClipboardList,
  HandCoins,
  Home,
  LogOut,
  Package,
  Plus,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '../context/KonteksAutentikasi';
import { getMenuGroups } from '../lib/menuNavigasi';
import { getThemeByKey, getThemeKeyByPath } from '../lib/temaGrup';

export default function KerangkaAplikasi() {
  const { user, hasModule, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [quickKasOpen, setQuickKasOpen] = useState(false);

  const menuGroups = getMenuGroups({ hasModule });

  useEffect(() => {
    setQuickKasOpen(false);
  }, [pathname]);

  const handleBack = () => {
    navigate(routeThemeKey !== 'all' ? `/dashboard?tab=${routeThemeKey}` : '/dashboard');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const activeGroup = menuGroups.find((g) => g.items.some((item) => pathname === item.to));
  const activeItem = activeGroup?.items.find((item) => pathname === item.to);
  const isDashboard = pathname === '/dashboard';
  const [dashboardThemeKey, setDashboardThemeKey] = useState('all');
  const routeThemeKey = getThemeKeyByPath(pathname);
  const activeTheme = getThemeByKey(isDashboard ? dashboardThemeKey : routeThemeKey);

  return (
    <div
      data-tema={activeTheme.key}
      data-tema-subpage={!isDashboard ? 'true' : undefined}
      className={`min-h-screen flex flex-col ${activeTheme.pageBg} text-[#151719] transition-colors duration-300`}
    >
      {/* Desktop Top Navigation Bar (Hanya logo & teks SakuBumi di sub-halaman) */}
      {!isDashboard && (
        <header
          className={`hidden lg:block sticky top-0 z-40 ${activeTheme.headerBg} text-white shadow-sm no-print transition-colors duration-300`}
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center">
            <Link to="/dashboard" className="flex items-center gap-2.5 shrink-0 group">
              <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                <img src="/bh%201.png" alt="SakuBumi" className="w-full h-full object-contain" />
              </div>
              <p className="font-display font-extrabold text-base tracking-tight text-white">
                Saku<span className="text-[#A3D929]">Bumi</span>
              </p>
            </Link>
          </div>
        </header>
      )}

      {/* Mobile Sub-page Header (Hanya muncul di sub-halaman; di /dashboard header menyatu di HalamanDashboard) */}
      {!isDashboard && (
        <header className={`lg:hidden sticky top-0 z-40 ${activeTheme.headerBg} text-white px-4 h-14 flex items-center justify-between gap-3 shadow-xs no-print transition-colors duration-300`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">
                {activeItem?.label || activeGroup?.title || 'SakuBumi'}
              </p>
              {activeGroup && (
                <p className="text-[10px] text-white/75 truncate">{activeGroup.title}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0"
            aria-label="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </header>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 w-full ${
          isDashboard
            ? 'px-0 pt-0 pb-20 lg:pb-8'
            : 'max-w-7xl mx-auto px-4 pt-4 pb-20 sm:px-6 sm:pt-5 lg:px-8 lg:py-6'
        }`}
      >
        {/* Desktop Sub-page Breadcrumb */}
        {!isDashboard && (
          <div className="hidden lg:flex mb-4 items-center gap-2 text-xs no-print">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200/80 hover:border-[#EC4899] text-[#151719] font-bold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali</span>
            </button>
            {activeGroup && (
              <>
                <span className="text-slate-400">/</span>
                <span className="font-semibold text-slate-500">{activeGroup.title}</span>
              </>
            )}
            {activeItem && (
              <>
                <span className="text-slate-400">/</span>
                <span className="font-extrabold text-[#0F4C36]">{activeItem.label}</span>
              </>
            )}
          </div>
        )}

        <Suspense
          fallback={
            <div className="space-y-4 animate-pulse p-4">
              <div className="h-8 w-48 bg-slate-200 rounded-xl" />
              <div className="h-32 bg-white rounded-2xl" />
              <div className="h-48 bg-white rounded-2xl" />
            </div>
          }
        >
          <Outlet context={{ setDashboardThemeKey }} />
        </Suspense>
      </main>

      {/* Quick Action Popup Backdrop */}
      {quickKasOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden no-print"
          onClick={() => setQuickKasOpen(false)}
        />
      )}

      {/* Flat Native-Style Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi utama mobile"
        className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-white border-t border-slate-200/90 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] no-print"
      >
          {/* Quick Action Floating Strip */}
          {quickKasOpen && (
            <div className="absolute -top-14 inset-x-0 flex items-center justify-center gap-2.5 px-4">
              {hasModule('KAS') ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickKasOpen(false);
                      navigate('/kas/transaksi?catat=MASUK');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0F4C36] text-white text-xs font-extrabold shadow-lg"
                  >
                    <ArrowDownLeft className="w-4 h-4 text-[#A3D929]" />
                    <span>Kas Masuk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickKasOpen(false);
                      navigate('/kas/transaksi?catat=KELUAR');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F06418] text-white text-xs font-extrabold shadow-lg"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>Kas Keluar</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setQuickKasOpen(false);
                    navigate(hasModule('BANK_SAMPAH') ? '/bank-sampah/setoran' : '/pos/produk');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0F4C36] text-white text-xs font-extrabold shadow-lg"
                >
                  <Plus className="w-4 h-4 text-[#A3D929]" />
                  <span>
                    {hasModule('BANK_SAMPAH') ? 'Catat Setoran' : 'Kelola Produk'}
                  </span>
                </button>
              )}
            </div>
          )}

          <div className="max-w-lg mx-auto h-16 grid grid-cols-3 items-stretch">
            {/* 1. Beranda */}
            <NavLink
              to="/dashboard"
              onClick={() => setQuickKasOpen(false)}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                  isActive ? 'text-[#0F4C36] font-extrabold' : 'text-slate-500 font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute top-0 w-9 h-[3px] rounded-b-full bg-[#F06418]" />
                  )}
                  <Home className="w-5 h-5" />
                  <span>Beranda</span>
                </>
              )}
            </NavLink>

            {/* 2. Catat (Center) */}
            <button
              type="button"
              onClick={() => setQuickKasOpen((prev) => !prev)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                quickKasOpen ? 'text-[#F06418] font-extrabold' : 'text-slate-500 font-medium'
              }`}
            >
              <PlusCircle className="w-5 h-5 text-[#F06418]" />
              <span>Catat</span>
            </button>

            {/* 3. Pesanan */}
            <NavLink
              to={hasModule('KAS') ? '/kas/pesanan' : '/bank-sampah/setoran'}
              onClick={() => setQuickKasOpen(false)}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                  isActive ? 'text-[#0F4C36] font-extrabold' : 'text-slate-500 font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute top-0 w-9 h-[3px] rounded-b-full bg-[#F06418]" />
                  )}
                  <ClipboardList className="w-5 h-5" />
                  <span>{hasModule('KAS') ? 'Pesanan' : 'Setoran'}</span>
                </>
              )}
            </NavLink>
          </div>
        </nav>
    </div>
  );
}
