import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthRoutesShell from './components/AuthRoutesShell';
import ProtectedRoute from './components/ProtectedRoute';

import SignUpPage from './pages/auth/SignUpPage';
import SignInPage from './pages/auth/SignInPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import LandingPage from './pages/LandingPage';
import SplashScreenPage from './pages/SplashScreenPage';

import DashboardPage from './pages/DashboardPage';
import WalletsPage from './pages/WalletsPage';
import WalletDetailPage from './pages/WalletDetailPage';
import TransactionsPage from './pages/TransactionsPage';
import DebtsPage from './pages/DebtsPage';
import PlanningPage from './pages/PlanningPage';
import ContactsPage from './pages/ContactsPage';
import ContactDetailPage from './pages/ContactDetailPage';
import ReportsPage from './pages/ReportsPage';
import MasterDataPage from './pages/MasterDataPage';
import StoreProfilePage from './pages/StoreProfilePage';
import TeamAuditPage from './pages/TeamAuditPage';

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
      <BrowserRouter>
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
