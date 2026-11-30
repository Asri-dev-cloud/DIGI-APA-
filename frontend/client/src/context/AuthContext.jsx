import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'digi_karya_token';
const USER_KEY = 'digi_karya_user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem(USER_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [sessionInfo, setSessionInfo] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const saveSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setSessionInfo(null);
  }, []);

  const verifySession = useCallback(async () => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (!activeToken) {
      setIsCheckingAuth(false);
      return false;
    }

    setIsCheckingAuth(true);
    try {
      const { data } = await api.get('/auth/me');
      if (data?.success && data.user) {
        setUser(data.user);
        setSessionInfo(data.session || null);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        return true;
      }
      logout();
      return false;
    } catch {
      logout();
      return false;
    } finally {
      setIsCheckingAuth(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      verifySession();
    } else {
      setIsCheckingAuth(false);
    }
  }, [token, verifySession]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        sessionInfo,
        isAuthenticated: Boolean(token && user),
        isCheckingAuth,
        saveSession,
        logout,
        verifySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
