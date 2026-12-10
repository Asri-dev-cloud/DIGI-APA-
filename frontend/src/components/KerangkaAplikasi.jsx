import { useEffect, useState } from 'react';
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
  Receipt,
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
  ExternalLink,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/KonteksAutentikasi';

export default function KerangkaAplikasi() {
  const { user, isAdmin, hasModule, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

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
        { to: '/pos/kasir', label: 'Kasir Penjualan', icon: ShoppingCart },
        { to: '/pos/produk', label: 'Stok Produk Panen', icon: Package },
        { to: '/pos/riwayat', label: 'Riwayat Penjualan', icon: Receipt },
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
        { to: '/bank-sampah/penarikan', label: 'Penarikan Tabungan', icon: Banknote },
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

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E6D8] text-[#151719]">
      {/* Brand */}
      <div className="px-4 py-4 border-b border-[#EEF1E6] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FAF7E8] border border-[#D6DFC8] p-1 flex items-center justify-center overflow-hidden shrink-0">
            <img src="/bh%201.png" alt="Bumi Hade" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <p className="font-extrabold text-sm tracking-tight text-[#0F4C36] leading-tight truncate">BUMI HADE</p>
            <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-[#EBF5D6] text-[#0F4C36] text-[10px] font-extrabold tracking-wide uppercase">
              Manajemen Terpadu
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#436152] hover:bg-[#FAF7E8]"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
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

        <div className="pt-3 mt-2 border-t border-[#EEF1E6]">
          <a
            href="/cek-tabungan"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#436152] hover:bg-[#FAF7E8] hover:text-[#0F4C36] transition-all"
          >
            <span className="flex items-center gap-2">
              <Recycle className="w-4 h-4 text-[#0F4C36]" />
              Portal Cek Tabungan
            </span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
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
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Topbar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#E2E6D8] px-4 py-3 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-xl bg-[#FAF7E8] text-[#0F4C36] border border-[#D6DFC8]"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="font-extrabold text-sm text-[#0F4C36]">BUMI HADE</p>
              <p className="text-[11px] text-[#436152]">{user?.nama}</p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#A3D929] text-[#0F4C36]">
            {user?.role === 'ADMIN' ? 'Admin' : 'Pendamping'}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
