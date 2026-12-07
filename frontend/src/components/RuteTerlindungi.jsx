import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/KonteksAutentikasi';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isCheckingAuth } = useAuth();
  const location = useLocation();

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen w-full bg-[#EFE8DE] flex items-center justify-center p-6">
        <div className="bg-white border border-[#D7CEC0] rounded-2xl px-8 py-7 flex flex-col items-center gap-3 shadow-sm">
          <Loader2 className="w-6 h-6 animate-spin text-[#1664B0]" />
          <p className="text-sm font-semibold text-[#111111]">Memverifikasi sesi KasUs...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
