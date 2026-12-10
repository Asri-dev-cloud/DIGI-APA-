import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, TOKEN_KEY } from '../lib/klienApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setUser(null);
      setIsCheckingAuth(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data?.user || null);
      return res.data?.user || null;
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      return null;
    } finally {
      setIsCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
    const handleUnauth = () => logout();
    window.addEventListener('bumihade:unauthorized', handleUnauth);
    return () => window.removeEventListener('bumihade:unauthorized', handleUnauth);
  }, [refreshMe, logout]);

  const saveSession = useCallback((token, userData) => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
    setUser(userData || null);
  }, []);

  const login = async (identifier, password) => {
    const res = await api.post('/auth/login', { identifier, password });
    const { token, user: loggedUser } = res.data;
    saveSession(token, loggedUser);
    return loggedUser;
  };

  const isAdmin = user?.role === 'ADMIN';

  const hasModule = useCallback(
    (modul) => {
      if (!user) return false;
      if (user.role === 'ADMIN') return true;
      return Array.isArray(user.izin_modul) && user.izin_modul.includes(modul);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isCheckingAuth,
        isAdmin,
        hasModule,
        saveSession,
        login,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  return ctx;
}
