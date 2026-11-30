import { useState } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAssetUrl } from '../lib/api';
import { toast } from 'sonner';

function FallbackStoreMark() {
  return (
    <div className="w-9 h-9 rounded-xl bg-[#F2B705] text-[#151719] flex items-center justify-center shrink-0 shadow-sm font-editorial font-extrabold text-base relative">
      S
      <span className="w-2.5 h-2.5 rounded-full bg-[#E04F25] border-2 border-[#151719] absolute -top-0.5 -right-0.5" />
    </div>
  );
}

export default function AppShell({ title, subtitle, actions, children }) {
  const { user, store, isOwner, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const logoSrc = store?.logo_url ? getAssetUrl(store.logo_url) : null;
  const userInitial = (user?.name || 'S').trim().charAt(0).toUpperCase();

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

  const renderSidebarContent = (isCollapsed = false) => (
    <div className="h-full flex flex-col justify-between bg-[#151719] text-white select-none">
      {/* Brand Header */}
      <div className="px-4 h-16 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? 'mx-auto' : ''}`}>
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={store?.name || 'Logo Toko'}
              className="w-9 h-9 rounded-xl bg-white object-cover border border-white/20 shrink-0"
            />
          ) : (
            <FallbackStoreMark />
          )}

          {!isCollapsed && (
            <div className="min-w-0">
              <span className="font-editorial text-[15px] font-extrabold tracking-tight text-white block truncate uppercase">
                {store?.name || 'Surabi'}
              </span>
              <span className="text-[11px] font-medium text-[#F2B705]/90 block truncate">
                Keuangan UMKM
              </span>
            </div>
          )}
        </div>

        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Kecilkan sidebar"
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {isCollapsed && (
        <div className="px-3 pt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Perluas sidebar"
            className="hidden lg:inline-flex p-2 rounded-lg text-slate-400 hover:text-[#F2B705] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav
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
                      `group relative flex items-center ${
                        isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5'
                      } rounded-xl text-[13px] transition-all duration-150 ${
                        isActive
                          ? 'bg-[#F2B705] text-[#151719] font-bold shadow-sm'
                          : 'text-slate-300 font-medium hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                            isActive
                              ? 'text-[#151719]'
                              : 'text-slate-400 group-hover:text-[#F2B705]'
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
            <div className="w-8 h-8 rounded-lg bg-[#E04F25] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {userInitial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <p className="font-semibold text-xs text-white truncate">{user?.name}</p>
                <span
                  className={`rounded-full text-[10px] font-bold px-2 py-0.5 shrink-0 ${
                    isOwner
                      ? 'bg-[#F2B705] text-[#151719]'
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
            className="w-9 h-9 mx-auto rounded-lg bg-[#E04F25] text-white text-xs font-bold flex items-center justify-center"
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
    <div className="min-h-screen w-full bg-[#F7F4EC] flex overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden lg:block shrink-0 self-start bg-[#151719] sticky top-0 h-screen transition-all duration-200 z-20 ${
          collapsed ? 'w-[74px]' : 'w-[260px]'
        }`}
      >
        {renderSidebarContent(collapsed)}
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
            className="relative z-10 w-[264px] max-w-[85vw] h-full bg-[#151719] shadow-xl"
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
        {/* Clean Editorial Topbar */}
        <header className="no-print sticky top-0 z-10 bg-[#FBF8F1]/95 backdrop-blur border-b border-[#E6E0D4]">
          <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu"
                className="lg:hidden p-2 rounded-lg border border-[#E6E0D4] bg-white text-[#151719] hover:bg-[#F3EEE3] cursor-pointer shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-xl font-bold text-[#151719] tracking-tight truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs text-[#6B665D] truncate mt-0.5">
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

        {/* Page Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
