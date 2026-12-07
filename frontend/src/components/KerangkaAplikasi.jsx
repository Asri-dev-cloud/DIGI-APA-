import { useState, useRef, useLayoutEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  HandCoins,
  PiggyBank,
  FileBarChart2,
  Tags,
  Store,
  Users,
  Contact2,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/KonteksAutentikasi';
import { getAssetUrl } from '../lib/klienApi';
import { toast } from 'sonner';

function FallbackStoreMark({ size = 'md' }) {
  const dims = size === 'lg' ? 'w-16 h-16 text-2xl' : 'w-9 h-9 text-base';
  return (
    <div
      className={`${dims} rounded-full bg-[#1664B0] text-[#EFE8DE] flex items-center justify-center shrink-0 shadow-md font-display font-extrabold relative`}
    >
      K
      <span className="w-3 h-3 rounded-full bg-[#D21624] border-2 border-[#111111] absolute top-0 right-0" />
    </div>
  );
}

let savedSidebarScrollTop = 0;
let savedSidebarCollapsed = false;

export default function AppShell({ title, subtitle, actions, hero, children }) {
  const { user, store, isOwner, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => savedSidebarCollapsed);
  const desktopNavRef = useRef(null);

  useLayoutEffect(() => {
    if (desktopNavRef.current && savedSidebarScrollTop > 0) {
      desktopNavRef.current.scrollTop = savedSidebarScrollTop;
    }
  }, []);

  const handleToggleCollapsed = (next) => {
    savedSidebarCollapsed = next;
    setCollapsed(next);
  };

  const logoSrc = store?.logo_url ? getAssetUrl(store.logo_url) : null;
  const userInitial = (user?.name || 'K').trim().charAt(0).toUpperCase();

  const navGroups = [
    {
      label: 'Ringkasan',
      items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Transaksi',
      items: [
        { to: '/transactions', label: 'Kas Masuk & Keluar', icon: ArrowLeftRight },
        { to: '/wallets', label: 'Dompet & Rekening', icon: Wallet },
        { to: '/debts', label: 'Hutang & Piutang', icon: HandCoins },
      ],
    },
    {
      label: 'Perencanaan',
      items: [{ to: '/planning', label: 'Anggaran & Tagihan Rutin', icon: PiggyBank }],
    },
    {
      label: 'Relasi',
      items: [{ to: '/contacts', label: 'Data Kontak', icon: Contact2 }],
    },
    {
      label: 'Analisis',
      items: [{ to: '/reports', label: 'Laporan Keuangan', icon: FileBarChart2 }],
    },
    {
      label: 'Pengaturan',
      items: [
        { to: '/master-data', label: 'Kategori Kas', icon: Tags },
        { to: '/store-profile', label: 'Profil & Branding Toko', icon: Store },
        ...(isOwner ? [{ to: '/team', label: 'Manajemen Tim & Audit Log', icon: Users }] : []),
      ],
    },
  ];

  const handleLogout = () => {
    logout();
    toast.success('Anda telah keluar dari akun.');
    navigate('/login', { replace: true });
  };

  const renderSidebarContent = (isCollapsed = false, isDesktop = false) => (
    <div className="h-full flex flex-col justify-between bg-[#111111] text-white select-none">
      {/* Brand Header */}
      {isCollapsed ? (
        <div className="px-3 h-16 border-b border-white/10 flex items-center justify-center shrink-0">
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={store?.name || 'Logo Toko'}
              className="w-9 h-9 rounded-full bg-white object-cover border border-white/25 shrink-0"
            />
          ) : (
            <FallbackStoreMark size="md" />
          )}
        </div>
      ) : (
        <div className="relative px-4 pt-6 pb-5 border-b border-white/10 flex flex-col items-center text-center shrink-0">
          <button
            type="button"
            onClick={() => handleToggleCollapsed(true)}
            title="Kecilkan sidebar"
            className="hidden lg:inline-flex absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>

          {logoSrc ? (
            <img
              src={logoSrc}
              alt={store?.name || 'Logo Toko'}
              className="w-16 h-16 rounded-full bg-white object-cover border-2 border-white/20 shadow-lg shrink-0"
            />
          ) : (
            <FallbackStoreMark size="lg" />
          )}

          <div className="mt-3 w-full min-w-0">
            <span className="font-display text-[17px] font-bold tracking-tight text-white block truncate">
              {store?.name || 'KasUs'}
            </span>
            <span className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#1664B0] block truncate">
              {store?.business_type || 'Manajemen Kas'}
            </span>
          </div>
        </div>
      )}

      {isCollapsed && (
        <div className="px-3 pt-3 flex justify-center">
          <button
            type="button"
            onClick={() => handleToggleCollapsed(false)}
            title="Perluas sidebar"
            className="hidden lg:inline-flex p-2 rounded-lg text-slate-400 hover:text-[#1664B0] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav
        ref={isDesktop ? desktopNavRef : undefined}
        onScroll={
          isDesktop
            ? (e) => {
              savedSidebarScrollTop = e.currentTarget.scrollTop;
            }
            : undefined
        }
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
        aria-label="Navigasi Aplikasi"
      >
        {navGroups.map((group, groupIdx) => (
          <div key={group.label} className="space-y-1">
            {!isCollapsed ? (
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                {group.label}
              </p>
            ) : (
              groupIdx > 0 && <div className="mx-2 my-2 border-t border-white/10" />
            )}

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={isCollapsed ? item.label : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `group relative flex items-center ${isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5'
                      } rounded-xl text-[13px] transition-all duration-150 ${isActive
                        ? 'bg-[#1664B0] text-[#EFE8DE] font-bold shadow-sm'
                        : 'text-slate-300 font-medium hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 transition-colors ${isActive
                              ? 'text-[#111111]'
                              : 'text-slate-400 group-hover:text-[#1664B0]'
                            }`}
                        />
                        {!isCollapsed && <span className="truncate">{item.label}</span>}
                      </div>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User & Logout */}
      <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
        {!isCollapsed ? (
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#D21624] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {userInitial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <p className="font-semibold text-xs text-white truncate">{user?.name}</p>
                <span
                  className={`rounded-full text-[10px] font-bold px-2 py-0.5 shrink-0 ${isOwner
                      ? 'bg-[#1664B0] text-[#EFE8DE]'
                      : 'bg-white/15 text-slate-200'
                    }`}
                >
                  {isOwner ? 'Pemilik' : 'Staf'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
        ) : (
          <div
            title={`${user?.name} (${isOwner ? 'Pemilik' : 'Staf'})`}
            className="w-9 h-9 mx-auto rounded-lg bg-[#D21624] text-white text-xs font-bold flex items-center justify-center"
          >
            {userInitial}
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title={isCollapsed ? 'Keluar' : undefined}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 border border-white/10 text-xs font-semibold py-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          {!isCollapsed && <span>Keluar</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#EFE8DE] relative flex overflow-x-clip">
      {/* Subtle Modern Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 right-0 w-[420px] h-[420px] rounded-full bg-[#1664B0]/[0.07] blur-3xl z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 left-1/3 w-[360px] h-[360px] rounded-full bg-[#D21624]/[0.05] blur-3xl z-0"
      />
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden lg:block shrink-0 self-start bg-[#111111] sticky top-0 h-screen transition-all duration-200 z-20 ${collapsed ? 'w-[74px]' : 'w-[260px]'
          }`}
      >
        {renderSidebarContent(collapsed, true)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <motion.div
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            className="relative z-10 w-[264px] max-w-[85vw] h-full bg-[#111111] shadow-xl"
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className="absolute top-3.5 right-3 z-20 p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent(false)}
          </motion.div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Airy Topbar */}
        <header className="no-print sticky top-0 z-30 bg-[#EFE8DE]/85 backdrop-blur-xl border-b border-[#111111]/[0.07]">
          <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-xl font-bold text-[#111111] tracking-tight truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs text-[#111111]/60 truncate mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {actions && (
              <div className="w-full sm:w-auto flex flex-wrap items-center gap-2 min-w-0">
                {actions}
              </div>
            )}
          </div>
        </header>

        {/* Full-bleed Hero / Top Section */}
        {hero}

        {/* Page Content (extra bottom padding on mobile for floating bottom nav) */}
        <main className="relative z-0 flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 lg:pb-8 space-y-4 sm:space-y-6">
          {children}
        </main>
      </div>

      {/* Floating Curved Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi cepat mobile"
        className="no-print lg:hidden fixed bottom-3 inset-x-3 z-40 pb-[env(safe-area-inset-bottom)] pointer-events-none"
      >
        <div className="relative max-w-md mx-auto pointer-events-auto">
          {/* Center curved dome behind elevated action button */}
          <div
            aria-hidden="true"
            className="absolute -top-5 left-1/2 -translate-x-1/2 w-[74px] h-[74px] rounded-full bg-[#16181D] border-t border-white/12 shadow-[0_-6px_20px_rgba(17,17,17,0.22)]"
          />

          {/* Main dark floating pill */}
          <div className="relative grid grid-cols-5 items-end rounded-[28px] bg-[#16181D]/95 backdrop-blur-xl border border-white/10 px-2 pt-2 pb-2.5 shadow-[0_18px_40px_-10px_rgba(17,17,17,0.5)]">
            {[
              { to: '/dashboard', label: 'Beranda', icon: LayoutDashboard },
              { to: '/wallets', label: 'Dompet', icon: Wallet },
              { to: '/transactions?action=new', label: 'Catat', icon: Plus, isCenter: true },
              { to: '/debts', label: 'Kasbon', icon: HandCoins },
              { key: 'menu', label: 'Menu', icon: Menu, isMenu: true },
            ].map((tab) =>
              tab.isCenter ? (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className="relative flex flex-col items-center justify-end -mt-8 group"
                >
                  <div className="w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#3B82F6] via-[#2563EB] to-[#1664B0] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(37,99,235,0.6)] ring-4 ring-[#16181D] group-hover:scale-105 group-active:scale-95 transition-transform">
                    <tab.icon className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <span className="mt-1 text-[10px] font-bold text-white/80 group-hover:text-white tracking-tight">
                    {tab.label}
                  </span>
                </NavLink>
              ) : tab.isMenu ? (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka menu"
                  className={`relative flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                    mobileMenuOpen ? 'text-white' : 'text-white/45 hover:text-white/80'
                  }`}
                >
                  <tab.icon
                    className={`w-[19px] h-[19px] transition-transform ${
                      mobileMenuOpen ? 'text-white scale-105' : 'text-white/45'
                    }`}
                  />
                  <span className="truncate leading-none">{tab.label}</span>
                  <span
                    className={`h-1 rounded-full transition-all duration-200 ${
                      mobileMenuOpen
                        ? 'w-6 bg-[#EF4444] shadow-[0_0_10px_#EF4444]'
                        : 'w-0 bg-transparent'
                    }`}
                  />
                </button>
              ) : (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={({ isActive }) =>
                    `relative flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-semibold transition-colors ${
                      isActive ? 'text-white' : 'text-white/45 hover:text-white/80'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <tab.icon
                        className={`w-[19px] h-[19px] transition-transform ${
                          isActive ? 'text-white scale-105' : 'text-white/45'
                        }`}
                      />
                      <span className="truncate leading-none">{tab.label}</span>
                      <span
                        className={`h-1 rounded-full transition-all duration-200 ${
                          isActive
                            ? 'w-6 bg-[#EF4444] shadow-[0_0_10px_#EF4444]'
                            : 'w-0 bg-transparent'
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              )
            )}
          </div>
        </div>
      </nav>
    </div>
  );
}
