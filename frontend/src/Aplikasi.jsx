import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/KonteksAutentikasi';
import KerangkaAplikasi from './components/KerangkaAplikasi';
import AuthRoutesShell from './components/RuteAutentikasi';

const SignInPage = lazy(() => import('./pages/auth/HalamanMasuk'));
const SignUpPage = lazy(() => import('./pages/auth/HalamanDaftar'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/HalamanLupaSandi'));
const LandingPage = lazy(() => import('./pages/HalamanUtama'));
const SplashScreenPage = lazy(() => import('./pages/HalamanPembuka'));
const HalamanPortalWarga = lazy(() => import('./pages/HalamanPortalWarga'));
const HalamanDashboard = lazy(() => import('./pages/HalamanDashboard'));

const HalamanKasTransaksi = lazy(() => import('./pages/kas/HalamanKasTransaksi'));
const HalamanKasPesanan = lazy(() => import('./pages/kas/HalamanKasPesanan'));
const HalamanKasDompet = lazy(() => import('./pages/kas/HalamanKasDompet'));
const HalamanKasHutangPiutang = lazy(() => import('./pages/kas/HalamanKasHutangPiutang'));
const HalamanKasAnggaranTagihan = lazy(() => import('./pages/kas/HalamanKasAnggaranTagihan'));
const HalamanKasLaporan = lazy(() => import('./pages/kas/HalamanKasLaporan'));

const HalamanPosProduk = lazy(() => import('./pages/pos/HalamanPosProduk'));

const HalamanBsSetoran = lazy(() => import('./pages/bank-sampah/HalamanBsSetoran'));
const HalamanBsPenarikan = lazy(() => import('./pages/bank-sampah/HalamanBsPenarikan'));
const HalamanBsJualPengepul = lazy(() => import('./pages/bank-sampah/HalamanBsJualPengepul'));
const HalamanBsHarga = lazy(() => import('./pages/bank-sampah/HalamanBsHarga'));

const HalamanMasterWarga = lazy(() => import('./pages/master/HalamanMasterWarga'));
const HalamanMasterKontak = lazy(() => import('./pages/master/HalamanMasterKontak'));
const HalamanMasterPengguna = lazy(() => import('./pages/master/HalamanMasterPengguna'));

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
      import('./pages/HalamanDashboard');
      import('./pages/kas/HalamanKasPesanan');
      import('./pages/kas/HalamanKasTransaksi');
      import('./pages/bank-sampah/HalamanBsSetoran');
      import('./pages/pos/HalamanPosProduk');
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(prefetch, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(prefetch, 1500);
    return () => clearTimeout(t);
  }, []);

  return (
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
              <Route path="/kas/anggaran-tagihan" element={<ModuleRoute modul="KAS"><HalamanKasAnggaranTagihan /></ModuleRoute>} />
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
  );
}
