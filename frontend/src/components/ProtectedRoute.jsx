import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isCheckingAuth } = useAuth();
  const location = useLocation();

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen w-full bg-[#F7F4EC] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl px-8 py-7 flex flex-col items-center gap-3 shadow-sm">
          <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
          <p className="text-sm font-semibold text-slate-700">Memverifikasi sesi Surabi...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
