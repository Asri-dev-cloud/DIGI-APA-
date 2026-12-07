import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../lib/klienApi';

const AuthContext = createContext(null);

const TOKEN_KEY = 'digi_karya_token';
const USER_KEY = 'digi_karya_user';
const STORE_KEY = 'digi_karya_store';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [store, setStoreState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const saveSession = useCallback((nextToken, nextUser, nextStore) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    if (nextStore) {
      localStorage.setItem(STORE_KEY, JSON.stringify(nextStore));
      setStoreState(nextStore);
    }
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const updateStore = useCallback((nextStore) => {
    if (nextStore) {
      localStorage.setItem(STORE_KEY, JSON.stringify(nextStore));
      setStoreState(nextStore);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(STORE_KEY);
    setToken(null);
    setUser(null);
    setStoreState(null);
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
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        if (data.store) {
          setStoreState(data.store);
          localStorage.setItem(STORE_KEY, JSON.stringify(data.store));
        }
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
        store,
        isOwner: user?.role === 'owner',
        isAuthenticated: Boolean(token && user),
        isCheckingAuth,
        saveSession,
        updateStore,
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
