import { Component, lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/KonteksAutentikasi';
import KerangkaAplikasi from './components/KerangkaAplikasi';
import AuthRoutesShell from './components/RuteAutentikasi';

// Auto-reload sekali jika chunk lama gagal dimuat setelah deploy baru di Vercel
function lazyRetry(factory) {
  return lazy(async () => {
    const reloadKey = 'bh_chunk_reloaded';
    try {
      const mod = await factory();
      sessionStorage.removeItem(reloadKey);
      return mod;
    } catch (err) {
      if (!sessionStorage.getItem(reloadKey)) {
        sessionStorage.setItem(reloadKey, '1');
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    }
  });
}

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('AppErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#FAF7E8] flex items-center justify-center p-6">
          <div className="max-w-sm w-full bg-white border border-[#D6DFC8] rounded-3xl p-6 text-center space-y-4 shadow-sm">
            <img src="/bh%201.png" alt="Bumi Hade" className="w-12 h-12 object-contain mx-auto" />
            <div className="space-y-1">
              <h1 className="font-display text-lg font-extrabold text-[#0F4C36]">
                Halaman Gagal Dimuat
              </h1>
              <p className="text-xs text-[#577364] leading-relaxed">
                Biasanya terjadi karena pembaruan aplikasi atau koneksi terputus. Silakan muat ulang halaman.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem('bh_chunk_reloaded');
                  window.location.reload();
                }}
                className="w-full py-2.5 rounded-full bg-[#0F4C36] hover:bg-[#146346] text-white text-xs font-extrabold transition-colors"
              >
                Muat Ulang Halaman
              </button>
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem('bh_chunk_reloaded');
                  window.location.href = '/login';
                }}
                className="w-full py-2.5 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-[#0F4C36] text-xs font-extrabold transition-colors"
              >
                Kembali ke Login
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const SignInPage = lazyRetry(() => import('./pages/auth/HalamanMasuk'));
const SignUpPage = lazyRetry(() => import('./pages/auth/HalamanDaftar'));
const ForgotPasswordPage = lazyRetry(() => import('./pages/auth/HalamanLupaSandi'));
const LandingPage = lazyRetry(() => import('./pages/HalamanUtama'));
const SplashScreenPage = lazyRetry(() => import('./pages/HalamanPembuka'));
const HalamanPortalWarga = lazyRetry(() => import('./pages/HalamanPortalWarga'));
const HalamanDashboard = lazyRetry(() => import('./pages/HalamanDashboard'));

const HalamanKasTransaksi = lazyRetry(() => import('./pages/kas/HalamanKasTransaksi'));
const HalamanKasPesanan = lazyRetry(() => import('./pages/kas/HalamanKasPesanan'));
const HalamanKasDompet = lazyRetry(() => import('./pages/kas/HalamanKasDompet'));
const HalamanKasHutangPiutang = lazyRetry(() => import('./pages/kas/HalamanKasHutangPiutang'));
const HalamanKasLaporan = lazyRetry(() => import('./pages/kas/HalamanKasLaporan'));

const HalamanPosProduk = lazyRetry(() => import('./pages/pos/HalamanPosProduk'));

const HalamanBsSetoran = lazyRetry(() => import('./pages/bank-sampah/HalamanBsSetoran'));
const HalamanBsPenarikan = lazyRetry(() => import('./pages/bank-sampah/HalamanBsPenarikan'));
const HalamanBsJualPengepul = lazyRetry(() => import('./pages/bank-sampah/HalamanBsJualPengepul'));
const HalamanBsHarga = lazyRetry(() => import('./pages/bank-sampah/HalamanBsHarga'));

const HalamanMasterWarga = lazyRetry(() => import('./pages/master/HalamanMasterWarga'));
const HalamanMasterKontak = lazyRetry(() => import('./pages/master/HalamanMasterKontak'));
const HalamanMasterPengguna = lazyRetry(() => import('./pages/master/HalamanMasterPengguna'));

function RouteLoader() {
  return (
    <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-6">
      <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-2xl px-6 py-4 shadow-sm">
        <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
        <p className="text-sm font-semibold text-emerald-900">Memuat Sistem Bumi Hade...</p>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, isCheckingAuth } = useAuth();
  if (isCheckingAuth) return <RouteLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function GuestOnlyRoute({ children }) {
  const { isAuthenticated, isCheckingAuth, user } = useAuth();
  if (isCheckingAuth) return <RouteLoader />;
  if (isAuthenticated) {
    return <Navigate to={user?.role === 'WARGA' ? '/portal-warga' : '/dashboard'} replace />;
  }
  return children;
}

function StaffOnlyRoute({ children }) {
  const { isAuthenticated, isCheckingAuth, user } = useAuth();
  if (isCheckingAuth) return <RouteLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'WARGA') return <Navigate to="/portal-warga" replace />;
  return children;
}

function ModuleRoute({ modul, children }) {
  const { hasModule } = useAuth();
  if (!hasModule(modul)) return <Navigate to="/dashboard" replace />;
  return children;
}

function AdminOnlyRoute({ children }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  useEffect(() => {
    const prefetch = () => {
      try {
        import('./pages/HalamanDashboard').catch(() => {});
        import('./pages/kas/HalamanKasPesanan').catch(() => {});
        import('./pages/kas/HalamanKasTransaksi').catch(() => {});
        import('./pages/bank-sampah/HalamanBsSetoran').catch(() => {});
        import('./pages/pos/HalamanPosProduk').catch(() => {});
      } catch {
        // abaikan error prefetch
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(prefetch, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(prefetch, 1500);
    return () => clearTimeout(t);
  }, []);

  return (
    <AppErrorBoundary>
      <AuthProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Toaster
          position="top-center"
          richColors
          toastOptions={{
            style: { fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif', borderRadius: '12px' },
          }}
        />
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            {/* Public */}
            <Route path="/" element={<SplashScreenPage />} />
            <Route path="/splash" element={<SplashScreenPage />} />
            <Route path="/home" element={<LandingPage />} />
            <Route path="/cek-tabungan" element={<Navigate to="/portal-warga" replace />} />
            <Route
              path="/portal-warga"
              element={
                <ProtectedRoute>
                  <HalamanPortalWarga />
                </ProtectedRoute>
              }
            />
            <Route
              element={
                <GuestOnlyRoute>
                  <AuthRoutesShell />
                </GuestOnlyRoute>
              }
            >
              <Route path="/login" element={<SignInPage />} />
              <Route path="/register" element={<SignUpPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Protected App Shell (Pengurus & Admin) */}
            <Route
              element={
                <StaffOnlyRoute>
                  <KerangkaAplikasi />
                </StaffOnlyRoute>
              }
            >
              <Route path="/dashboard" element={<HalamanDashboard />} />

              {/* Kas & Keuangan */}
              <Route path="/kas/transaksi" element={<ModuleRoute modul="KAS"><HalamanKasTransaksi /></ModuleRoute>} />
              <Route path="/kas/pesanan" element={<ModuleRoute modul="KAS"><HalamanKasPesanan /></ModuleRoute>} />
              <Route path="/kas/dompet" element={<HalamanKasDompet />} />
              <Route path="/kas/hutang-piutang" element={<ModuleRoute modul="KAS"><HalamanKasHutangPiutang /></ModuleRoute>} />
              <Route path="/kas/laporan" element={<ModuleRoute modul="KAS"><HalamanKasLaporan /></ModuleRoute>} />

              {/* POS Buruan Hade */}
              <Route path="/pos/kasir" element={<Navigate to="/pos/produk" replace />} />
              <Route path="/pos/produk" element={<ModuleRoute modul="POS"><HalamanPosProduk /></ModuleRoute>} />
              <Route path="/pos/riwayat" element={<Navigate to="/kas/pesanan?tab=riwayat" replace />} />

              {/* Bank Sampah */}
              <Route path="/bank-sampah/setoran" element={<ModuleRoute modul="BANK_SAMPAH"><HalamanBsSetoran /></ModuleRoute>} />
              <Route path="/bank-sampah/penarikan" element={<ModuleRoute modul="BANK_SAMPAH"><HalamanBsPenarikan /></ModuleRoute>} />
              <Route path="/bank-sampah/jual-pengepul" element={<ModuleRoute modul="BANK_SAMPAH"><HalamanBsJualPengepul /></ModuleRoute>} />
              <Route path="/bank-sampah/harga" element={<ModuleRoute modul="BANK_SAMPAH"><HalamanBsHarga /></ModuleRoute>} />

              {/* Master Data & Pengaturan */}
              <Route path="/master/warga" element={<HalamanMasterWarga />} />
              <Route path="/master/kontak" element={<HalamanMasterKontak />} />
              <Route path="/master/pengguna" element={<AdminOnlyRoute><HalamanMasterPengguna /></AdminOnlyRoute>} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </AppErrorBoundary>
  );
}
