import { useState, useRef, useLayoutEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  ChevronDown,
  Settings2,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/KonteksAutentikasi';
import { getAssetUrl } from '../lib/klienApi';
import { toast } from 'sonner';

function FallbackStoreMark({ size = 'md' }) {
  const dims = size === 'lg' ? 'w-16 h-16 text-2xl' : 'w-9 h-9 text-base';
  return (
    <div
      className={`${dims} rounded-full bg-[#F06418] text-[#18191D] flex items-center justify-center shrink-0 shadow-md font-display font-extrabold relative`}
    >
      K
      <span className="w-3 h-3 rounded-full bg-[#FB923C] border-2 border-[#18191D] absolute top-0 right-0" />
    </div>
  );
}

let savedSidebarScrollTop = 0;
let savedSidebarCollapsed = false;

export default function AppShell({ title, subtitle, actions, hero, children }) {
  const { user, store, isOwner, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => savedSidebarCollapsed);
  const isSettingsRoute = ['/master-data', '/store-profile', '/team'].includes(location.pathname);
  const [settingsOpen, setSettingsOpen] = useState(isSettingsRoute);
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
        { to: '/personal', label: 'Uang Pribadi', icon: UserCheck },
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
    <div className="h-full flex flex-col justify-between bg-white text-slate-900 select-none">
      {/* Brand Header */}
      {isCollapsed ? (
        <div className="px-3 h-16 border-b border-[#EFEAD8] flex items-center justify-center shrink-0">
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={store?.name || 'Logo Toko'}
              className="w-9 h-9 rounded-xl bg-[#FAF7E8] object-cover border border-[#E6DFCE] shrink-0"
            />
          ) : (
            <FallbackStoreMark size="md" />
          )}
        </div>
      ) : (
        <div className="relative px-4 py-4 border-b border-[#EFEAD8] flex items-center gap-3 shrink-0">
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={store?.name || 'Logo Toko'}
              className="w-11 h-11 rounded-xl bg-[#FAF7E8] object-cover ring-2 ring-[#A3D929]/60 shadow-xs shrink-0"
            />
          ) : (
            <FallbackStoreMark size="md" />
          )}

          <div className="min-w-0 flex-1 pr-6">
            <span className="font-display text-[15px] font-bold tracking-tight text-[#0F4C36] block truncate">
              {store?.name || 'KasUs'}
            </span>
            <span className="mt-1 inline-flex items-center rounded-full bg-[#A3D929]/25 border border-[#A3D929]/50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#0F4C36] max-w-full truncate">
              {store?.business_type || 'Manajemen Kas'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleToggleCollapsed(true)}
            title="Kecilkan sidebar"
            className="hidden lg:inline-flex absolute top-4 right-3 p-1.5 rounded-lg text-stone-400 hover:text-[#0F4C36] hover:bg-[#FAF7E8] transition-colors cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>
      )}

      {isCollapsed && (
        <div className="px-3 pt-3 flex justify-center">
          <button
            type="button"
            onClick={() => handleToggleCollapsed(false)}
            title="Perluas sidebar"
            className="hidden lg:inline-flex p-2 rounded-lg text-stone-400 hover:text-[#0F4C36] hover:bg-[#FAF7E8] transition-colors cursor-pointer"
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
        className="flex-1 overflow-y-auto px-3 py-4 space-y-4"
        aria-label="Navigasi Aplikasi"
      >
        {navGroups
          .filter((g) => g.label !== 'Pengaturan')
          .map((group, groupIdx) => (
            <div key={group.label} className="space-y-1">
              {!isCollapsed ? (
                <p className="px-3 pb-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  {group.label}
                </p>
              ) : (
                groupIdx > 0 && <div className="mx-2 my-2 border-t border-slate-100" />
              )}

              <div className="space-y-0.5">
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
                          ? 'bg-[#A3D929] text-[#0F4C36] font-bold shadow-[0_6px_16px_-4px_rgba(163,217,41,0.45)]'
                          : 'text-stone-600 font-medium hover:bg-[#FAF7E8] hover:text-[#0F4C36]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-[18px] h-[18px] shrink-0 transition-colors ${isActive
                                ? 'text-[#0F4C36]'
                                : 'text-stone-400 group-hover:text-[#0F4C36]'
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

        {/* Collapsible Settings Group */}
        {(() => {
          const settingsGroup = navGroups.find((g) => g.label === 'Pengaturan');
          if (!settingsGroup) return null;
          return (
            <div className="pt-2 border-t border-[#EFEAD8] space-y-1">
              {!isCollapsed ? (
                <button
                  type="button"
                  onClick={() => setSettingsOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12px] font-semibold text-stone-600 hover:text-[#1C1917] hover:bg-[#FAF7E8] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Settings2 className="w-4 h-4 text-stone-400" />
                    <span>Pengaturan Toko</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${settingsOpen ? 'rotate-180 text-[#0F4C36]' : ''}`}
                  />
                </button>
              ) : (
                <div className="mx-2 my-1 border-t border-[#EFEAD8]" />
              )}

              <AnimatePresence initial={false}>
                {(settingsOpen || isCollapsed) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden space-y-0.5"
                  >
                    {settingsGroup.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          title={isCollapsed ? item.label : undefined}
                          onClick={() => setMobileMenuOpen(false)}
                          className={({ isActive }) =>
                            `group relative flex items-center ${isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2 pl-4'
                            } rounded-xl text-[12.5px] transition-all duration-150 ${isActive
                              ? 'bg-[#A3D929] text-[#0F4C36] font-bold shadow-[0_6px_16px_-4px_rgba(163,217,41,0.45)]'
                              : 'text-stone-600 font-medium hover:bg-[#FAF7E8] hover:text-[#0F4C36]'
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Icon
                                className={`w-[16px] h-[16px] shrink-0 transition-colors ${isActive
                                    ? 'text-[#0F4C36]'
                                    : 'text-stone-400 group-hover:text-[#0F4C36]'
                                  }`}
                              />
                              {!isCollapsed && <span className="truncate">{item.label}</span>}
                            </div>
                          )}
                        </NavLink>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })()}
      </nav>

      {/* Bottom User & Logout */}
      <div className="p-3 border-t border-[#EFEAD8] space-y-2 shrink-0">
        {!isCollapsed ? (
          <div className="rounded-xl bg-[#FAF7E8] border border-[#E6DFCE] p-2.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#A3D929] text-[#0F4C36] text-xs font-extrabold flex items-center justify-center shrink-0">
              {userInitial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <p className="font-semibold text-xs text-[#0F4C36] truncate">{user?.name}</p>
                <span
                  className={`rounded-full text-[10px] font-bold px-2 py-0.5 shrink-0 ${isOwner
                      ? 'bg-[#A3D929]/30 text-[#0F4C36] border border-[#A3D929]/60'
                      : 'bg-stone-200/70 text-stone-700'
                    }`}
                >
                  {isOwner ? 'Pemilik' : 'Staf'}
                </span>
              </div>
              <p className="text-[11px] text-stone-500 truncate">{user?.email}</p>
            </div>
          </div>
        ) : (
          <div
            title={`${user?.name} (${isOwner ? 'Pemilik' : 'Staf'})`}
            className="w-9 h-9 mx-auto rounded-lg bg-[#A3D929] text-[#0F4C36] text-xs font-extrabold flex items-center justify-center"
          >
            {userInitial}
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title={isCollapsed ? 'Keluar' : undefined}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-stone-600 border border-[#E6DFCE] text-xs font-semibold py-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          {!isCollapsed && <span>Keluar</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#FAF7E8] relative flex overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden lg:block shrink-0 self-start bg-white border-r border-[#E6DFCE] sticky top-0 h-screen transition-all duration-200 z-20 ${collapsed ? 'w-[74px]' : 'w-[256px]'
          }`}
      >
        {renderSidebarContent(collapsed, true)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#18191D]/45 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <motion.div
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            className="relative z-10 w-[264px] max-w-[85vw] h-full bg-white shadow-xl"
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className="absolute top-3.5 right-3 z-20 p-1.5 rounded-lg text-stone-400 hover:bg-[#FAF7E8]"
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
        <header className="no-print sticky top-0 z-30 bg-[#FAF7E8]/85 backdrop-blur-xl border-b border-[#E6DFCE]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-xl font-bold text-[#18191D] tracking-tight truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs text-[#64748B] truncate mt-0.5">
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
            className="absolute -top-5 left-1/2 -translate-x-1/2 w-[74px] h-[74px] rounded-full bg-white border-t border-slate-200/80 shadow-[0_-6px_20px_rgba(15,23,42,0.08)]"
          />

          {/* Main light floating pill */}
          <div className="relative grid grid-cols-5 items-end rounded-[28px] bg-white/95 backdrop-blur-xl border border-slate-200/90 px-2 pt-2 pb-2.5 shadow-[0_14px_36px_-8px_rgba(15,23,42,0.16)]">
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
                  <div className="w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#92C71E] text-[#0F4C36] flex items-center justify-center shadow-[0_8px_22px_rgba(163,217,41,0.5)] ring-4 ring-white group-hover:scale-105 group-active:scale-95 transition-transform">
                    <tab.icon className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <span className="mt-1 text-[10px] font-bold text-[#0F4C36] tracking-tight">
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
                    mobileMenuOpen ? 'text-[#0F4C36]' : 'text-stone-400 hover:text-stone-700'
                  }`}
                >
                  <tab.icon
                    className={`w-[19px] h-[19px] transition-transform ${
                      mobileMenuOpen ? 'text-[#0F4C36] scale-105' : 'text-stone-400'
                    }`}
                  />
                  <span className="truncate leading-none">{tab.label}</span>
                  <span
                    className={`h-1 rounded-full transition-all duration-200 ${
                      mobileMenuOpen
                        ? 'w-6 bg-[#A3D929]'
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
                      isActive ? 'text-[#0F4C36]' : 'text-stone-400 hover:text-stone-700'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <tab.icon
                        className={`w-[19px] h-[19px] transition-transform ${
                          isActive ? 'text-[#0F4C36] scale-105' : 'text-stone-400'
                        }`}
                      />
                      <span className="truncate leading-none">{tab.label}</span>
                      <span
                        className={`h-1 rounded-full transition-all duration-200 ${
                          isActive
                            ? 'w-6 bg-[#A3D929]'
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
