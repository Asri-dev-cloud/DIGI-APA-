import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isCheckingAuth } = useAuth();
  const location = useLocation();

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen w-full bg-digi-canvas flex items-center justify-center p-6">
        <div className="bg-[#FDFBF7] border-2 border-[#1A1A1A] rounded-[28px] px-8 py-7 flex flex-col items-center gap-3 shadow-xl">
          <Loader2 className="w-7 h-7 animate-spin text-[#FF6B00]" />
          <p className="text-sm font-semibold text-[#1A1A1A]">
            Memverifikasi sesi Digi Karya...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
