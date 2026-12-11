import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, TOKEN_KEY } from '../lib/klienApi';

const AuthContext = createContext(null);
const USER_CACHE_KEY = 'bumihade_user_cache';

function readCachedUser() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const raw = localStorage.getItem(USER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readCachedUser());
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => {
    const hasToken = Boolean(localStorage.getItem(TOKEN_KEY));
    return hasToken && !readCachedUser();
  });

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_CACHE_KEY);
    setUser(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      localStorage.removeItem(USER_CACHE_KEY);
      setUser(null);
      setIsCheckingAuth(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      const nextUser = res.data?.user || null;
      if (nextUser) {
        localStorage.setItem(USER_CACHE_KEY, JSON.stringify(nextUser));
      } else {
        localStorage.removeItem(USER_CACHE_KEY);
      }
      setUser(nextUser);
      return nextUser;
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_CACHE_KEY);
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
    if (userData) {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(userData));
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
