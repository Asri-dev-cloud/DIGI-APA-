import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/KonteksAutentikasi';
import AuthRoutesShell from './components/RuteAutentikasi';
import ProtectedRoute from './components/RuteTerlindungi';

const SignUpPage = lazy(() => import('./pages/auth/HalamanDaftar'));
const SignInPage = lazy(() => import('./pages/auth/HalamanMasuk'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/HalamanLupaSandi'));
const LandingPage = lazy(() => import('./pages/HalamanUtama'));
const SplashScreenPage = lazy(() => import('./pages/HalamanPembuka'));

const DashboardPage = lazy(() => import('./pages/HalamanBeranda'));
const WalletsPage = lazy(() => import('./pages/HalamanDompet'));
const WalletDetailPage = lazy(() => import('./pages/HalamanDetailDompet'));
const TransactionsPage = lazy(() => import('./pages/HalamanTransaksi'));
const DebtsPage = lazy(() => import('./pages/HalamanKasbon'));
const PlanningPage = lazy(() => import('./pages/HalamanPerencanaan'));
const ContactsPage = lazy(() => import('./pages/HalamanKontak'));
const ContactDetailPage = lazy(() => import('./pages/HalamanDetailKontak'));
const ReportsPage = lazy(() => import('./pages/HalamanLaporan'));
const MasterDataPage = lazy(() => import('./pages/HalamanDataMaster'));
const StoreProfilePage = lazy(() => import('./pages/HalamanProfilToko'));
const TeamAuditPage = lazy(() => import('./pages/HalamanTimAudit'));
const PersonalFinancePage = lazy(() => import('./pages/HalamanUangPribadi'));

function RouteLoader() {
  return (
    <div className="min-h-screen w-full bg-[#FAF7E8] flex items-center justify-center p-6">
      <div className="flex items-center gap-3 bg-white border border-[#D6DFC8] rounded-2xl px-6 py-4 shadow-sm">
        <span className="w-3 h-3 rounded-full bg-[#F06418] animate-pulse" />
        <p className="text-sm font-semibold text-[#0F4C36]">Memuat halaman...</p>
      </div>
    </div>
  );
}

function GuestOnlyRoute({ children }) {
  const { isAuthenticated, isCheckingAuth } = useAuth();
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen w-full bg-[#FAF7E8] flex items-center justify-center p-6">
        <div className="bg-white border border-[#D6DFC8] rounded-2xl px-8 py-6 shadow-sm">
          <p className="text-sm font-semibold text-[#0F4C36]">Memeriksa sesi KasUs...</p>
        </div>
      </div>
    );
  }
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function OwnerOnlyRoute({ children }) {
  const { isOwner } = useAuth();
  if (!isOwner) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Toaster
          position="top-center"
          richColors
          toastOptions={{
            style: {
              fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
              borderRadius: '12px',
            },
          }}
        />
        <Suspense fallback={<RouteLoader />}>
        <Routes>
          {/* Splash Screen & Public Landing Page */}
          <Route path="/" element={<SplashScreenPage />} />
          <Route path="/splash" element={<SplashScreenPage />} />
          <Route path="/home" element={<LandingPage />} />

          {/* Auth Routes */}
          <Route
            element={
              <GuestOnlyRoute>
                <AuthRoutesShell />
              </GuestOnlyRoute>
            }
          >
            <Route path="/register" element={<SignUpPage />} />
            <Route path="/login" element={<SignInPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>

          {/* Protected App Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wallets"
            element={
              <ProtectedRoute>
                <WalletsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wallets/:id"
            element={
              <ProtectedRoute>
                <WalletDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedRoute>
                <TransactionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/debts"
            element={
              <ProtectedRoute>
                <DebtsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/planning"
            element={
              <ProtectedRoute>
                <PlanningPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contacts"
            element={
              <ProtectedRoute>
                <ContactsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contacts/:id"
            element={
              <ProtectedRoute>
                <ContactDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/master-data"
            element={
              <ProtectedRoute>
                <MasterDataPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/store-profile"
            element={
              <ProtectedRoute>
                <StoreProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/team"
            element={
              <ProtectedRoute>
                <OwnerOnlyRoute>
                  <TeamAuditPage />
                </OwnerOnlyRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/personal"
            element={
              <ProtectedRoute>
                <PersonalFinancePage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
