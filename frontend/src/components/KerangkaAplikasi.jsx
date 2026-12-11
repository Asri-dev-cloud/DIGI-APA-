import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  ClipboardList,
  HandCoins,
  PiggyBank,
  FileBarChart2,
  ShoppingCart,
  Package,
  Recycle,
  Scale,
  Banknote,
  Truck,
  Tags,
  Users,
  Contact,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../context/KonteksAutentikasi';

export default function KerangkaAplikasi() {
  const { user, isAdmin, hasModule, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickKasOpen, setQuickKasOpen] = useState(false);

  const dropdownGroups = [
    {
      key: 'kas',
      title: 'Kas & Keuangan',
      icon: Wallet,
      prefix: '/kas/',
      show: hasModule('KAS'),
      items: [
        { to: '/kas/transaksi', label: 'Kas Masuk & Keluar', icon: ArrowLeftRight },
        { to: '/kas/pesanan', label: 'Pencatatan Pesanan', icon: ClipboardList },
        { to: '/kas/dompet', label: 'Dompet & Rekening', icon: Wallet },
        { to: '/kas/hutang-piutang', label: 'Hutang & Piutang', icon: HandCoins },
        { to: '/kas/anggaran-tagihan', label: 'Anggaran & Tagihan', icon: PiggyBank },
        { to: '/kas/laporan', label: 'Laporan Keuangan', icon: FileBarChart2 },
      ],
    },
    {
      key: 'pos',
      title: 'POS Buruan Hade',
      icon: ShoppingCart,
      prefix: '/pos/',
      show: hasModule('POS'),
      items: [
        { to: '/pos/produk', label: 'Stok Produk Panen', icon: Package },
      ],
    },
    {
      key: 'bank_sampah',
      title: 'Bank Sampah',
      icon: Recycle,
      prefix: '/bank-sampah/',
      show: hasModule('BANK_SAMPAH'),
      items: [
        { to: '/bank-sampah/setoran', label: 'Input Setoran Sampah', icon: Scale },
        { to: '/bank-sampah/penarikan', label: 'Saldo & Penarikan', icon: Banknote },
        { to: '/bank-sampah/jual-pengepul', label: 'Jual ke Pengepul', icon: Truck },
        { to: '/bank-sampah/harga', label: 'Master Harga Sampah', icon: Tags },
      ],
    },
    {
      key: 'master',
      title: 'Master & Pengaturan',
      icon: Users,
      prefix: '/master/',
      show: true,
      items: [
        { to: '/master/warga', label: 'Data Warga', icon: Users },
        { to: '/master/kontak', label: 'Data Kontak', icon: Contact },
        ...(isAdmin ? [{ to: '/master/pengguna', label: 'Pendamping Admin', icon: ShieldCheck }] : []),
      ],
    },
  ].filter((g) => g.show);

  const [openGroups, setOpenGroups] = useState(() => {
    const initial = {};
    for (const g of dropdownGroups) {
      if (pathname.startsWith(g.prefix)) {
        initial[g.key] = true;
      }
    }
    return initial;
  });

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      for (const g of dropdownGroups) {
        if (pathname.startsWith(g.prefix)) {
          next[g.key] = true;
        }
      }
      return next;
    });
  }, [pathname]);

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initial = String(user?.nama || 'B').charAt(0).toUpperCase();

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E6D8] text-[#151719]">
      {/* Brand */}
      <div className="relative px-4 py-6 border-b border-[#EEF1E6] flex flex-col items-center text-center">
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden absolute top-3 right-3 p-1.5 rounded-lg text-[#436152] hover:bg-[#FAF7E8]"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>

        <img src="/bh%201.png" alt="SakuBumi" className="w-20 h-20 object-contain shrink-0" />
        <p className="mt-2.5 font-display font-extrabold text-lg tracking-tight text-[#0F4C36] leading-tight">
          Saku<span className="text-[#F06418]">Bumi</span>
        </p>
        <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-widest text-[#577364]">
          Bumi Hade RW 11
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
        <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Ringkasan
        </p>
        <NavLink
          to="/dashboard"
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
              isActive
                ? 'bg-[#A3D929] text-[#0F4C36] font-bold shadow-xs'
                : 'text-[#436152] font-semibold hover:bg-[#FAF7E8] hover:text-[#0F4C36]'
            }`
          }
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          <span className="truncate">Dashboard</span>
        </NavLink>

        {!hasModule('KAS') && (
          <NavLink
            to="/kas/dompet"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                isActive
                  ? 'bg-[#A3D929] text-[#0F4C36] font-bold shadow-xs'
                  : 'text-[#436152] font-semibold hover:bg-[#FAF7E8] hover:text-[#0F4C36]'
              }`
            }
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span className="truncate">Dompet &amp; Rekening</span>
          </NavLink>
        )}

        <p className="px-3 pt-3 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Modul Sistem
        </p>

        <div className="space-y-1">
          {dropdownGroups.map((group) => {
            const GroupIcon = group.icon;
            const isOpen = Boolean(openGroups[group.key]);
            const isGroupActive = pathname.startsWith(group.prefix);

            return (
              <div key={group.key} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                    isGroupActive
                      ? 'bg-[#EBF5D6] text-[#0F4C36] font-bold'
                      : 'text-[#436152] font-semibold hover:bg-[#FAF7E8] hover:text-[#0F4C36]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <GroupIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{group.title}</span>
                  </span>
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 shrink-0 text-[#0F4C36]" />
                  ) : (
                    <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="pl-4 ml-3 border-l-2 border-[#E2E6D8] space-y-0.5 py-1">
                    {group.items.map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          onClick={() => setMobileOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] transition-all ${
                              isActive
                                ? 'bg-[#A3D929] text-[#0F4C36] font-bold shadow-xs'
                                : 'text-[#436152] font-medium hover:bg-[#FAF7E8] hover:text-[#0F4C36]'
                            }`
                          }
                        >
                          <ItemIcon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      {/* User Profile & Logout */}
      <div className="p-3 border-t border-[#EEF1E6] space-y-2">
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF7E8] border border-[#E2E6D8]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#A3D929] text-[#0F4C36] font-extrabold text-xs flex items-center justify-center shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0F4C36] truncate">{user?.nama}</p>
              <p className="text-[10px] text-[#436152] truncate">@{user?.username}</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#EBF5D6] text-[#0F4C36] text-[10px] font-bold shrink-0">
            {user?.role === 'ADMIN' ? 'Admin' : 'Pendamping'}
          </span>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-[#E2E6D8] hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-bold text-[#436152] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF7E8] text-[#151719]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Topbar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#E2E6D8] px-4 py-3 flex items-center justify-between no-print">
          <div className="flex items-center gap-2.5">
            <img src="/bh%201.png" alt="SakuBumi" className="w-8 h-8 object-contain shrink-0" />
            <div>
              <p className="font-extrabold text-sm text-[#0F4C36]">
                Saku<span className="text-[#F06418]">Bumi</span>
              </p>
              <p className="text-[11px] text-[#436152]">{user?.nama}</p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#A3D929] text-[#0F4C36]">
            {user?.role === 'ADMIN' ? 'Admin' : 'Pendamping'}
          </span>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 max-w-7xl w-full mx-auto">
          <Suspense
            fallback={
              <div className="space-y-4 animate-pulse py-4">
                <div className="h-8 w-48 bg-[#E2E6D8] rounded-xl" />
                <div className="h-32 bg-white/80 border border-[#E2E6D8] rounded-2xl" />
                <div className="h-48 bg-white/80 border border-[#E2E6D8] rounded-2xl" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Quick Action Backdrop for Mobile Center '+' */}
      {quickKasOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[1px] lg:hidden no-print"
          onClick={() => setQuickKasOpen(false)}
        />
      )}

      {/* Mobile Center-Action Bottom Navigation (Admin & Pendamping) */}
      {!mobileOpen && (
      <nav
        aria-label="Navigasi cepat mobile"
        className="fixed bottom-3 inset-x-3 z-50 lg:hidden no-print"
      >
        {/* Popup Kas Masuk / Keluar */}
        {quickKasOpen && (
          <div className="mb-4 flex items-center justify-center gap-2.5">
            {hasModule('KAS') ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setQuickKasOpen(false);
                    navigate('/kas/transaksi?catat=MASUK');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0F4C36] text-white text-xs font-extrabold shadow-lg border border-white/15"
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
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F06418] text-white text-xs font-extrabold shadow-lg border border-white/15"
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
                <span>{hasModule('BANK_SAMPAH') ? 'Catat Setoran Sampah' : 'Kelola Produk Panen'}</span>
              </button>
            )}
          </div>
        )}

        <div className="relative bg-white/95 backdrop-blur-md border border-[#D6DFC8] rounded-[24px] shadow-[0_12px_32px_-6px_rgba(15,76,54,0.22)] h-16 px-1 grid grid-cols-5 items-center">
          {/* 1. Beranda */}
          <NavLink
            to="/dashboard"
            onClick={() => setQuickKasOpen(false)}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${
                isActive ? 'text-[#F06418]' : 'text-[#436152]'
              }`
            }
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Beranda</span>
          </NavLink>

          {/* 2. Pencatatan Pesanan */}
          <NavLink
            to={hasModule('KAS') ? '/kas/pesanan' : '/bank-sampah/setoran'}
            onClick={() => setQuickKasOpen(false)}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${
                isActive ? 'text-[#F06418]' : 'text-[#436152]'
              }`
            }
          >
            <ClipboardList className="w-5 h-5" />
            <span>{hasModule('KAS') ? 'Pesanan' : 'Setoran'}</span>
          </NavLink>

          {/* 3. Center '+' Action (Input Kas Masuk & Keluar) */}
          <div className="flex flex-col items-center justify-center -mt-7">
            <button
              type="button"
              onClick={() => setQuickKasOpen((prev) => !prev)}
              aria-label="Input Kas Masuk atau Keluar"
              className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-[0_8px_20px_rgba(240,100,24,0.45)] ring-4 ring-[#FAF7E8] transition-transform ${
                quickKasOpen ? 'bg-[#0F4C36] rotate-45' : 'bg-[#F06418]'
              }`}
            >
              <Plus className="w-6 h-6" strokeWidth={2.75} />
            </button>
          </div>

          {/* 4. Stok Produk Panen */}
          <NavLink
            to={hasModule('POS') ? '/pos/produk' : '/bank-sampah/penarikan'}
            onClick={() => setQuickKasOpen(false)}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${
                isActive ? 'text-[#F06418]' : 'text-[#436152]'
              }`
            }
          >
            <Package className="w-5 h-5" />
            <span>{hasModule('POS') ? 'Produk' : 'Penarikan'}</span>
          </NavLink>

          {/* 5. Menu Hamburger */}
          <button
            type="button"
            onClick={() => {
              setQuickKasOpen(false);
              setMobileOpen(true);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition-colors ${
              mobileOpen ? 'text-[#F06418]' : 'text-[#436152]'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span>Menu</span>
          </button>
        </div>
      </nav>
      )}
    </div>
  );
}
