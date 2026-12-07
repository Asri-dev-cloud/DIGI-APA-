import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/KonteksAutentikasi';
import AuthRoutesShell from './components/RuteAutentikasi';
import ProtectedRoute from './components/RuteTerlindungi';

import SignUpPage from './pages/auth/HalamanDaftar';
import SignInPage from './pages/auth/HalamanMasuk';
import ForgotPasswordPage from './pages/auth/HalamanLupaSandi';
import LandingPage from './pages/HalamanUtama';
import SplashScreenPage from './pages/HalamanPembuka';

import DashboardPage from './pages/HalamanBeranda';
import WalletsPage from './pages/HalamanDompet';
import WalletDetailPage from './pages/HalamanDetailDompet';
import TransactionsPage from './pages/HalamanTransaksi';
import DebtsPage from './pages/HalamanKasbon';
import PlanningPage from './pages/HalamanPerencanaan';
import ContactsPage from './pages/HalamanKontak';
import ContactDetailPage from './pages/HalamanDetailKontak';
import ReportsPage from './pages/HalamanLaporan';
import MasterDataPage from './pages/HalamanDataMaster';
import StoreProfilePage from './pages/HalamanProfilToko';
import TeamAuditPage from './pages/HalamanTimAudit';

function GuestOnlyRoute({ children }) {
  const { isAuthenticated, isCheckingAuth } = useAuth();
  if (!isCheckingAuth && isAuthenticated) {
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

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
