import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { api } from '../lib/klienApi';

const AuthContext = createContext(null);

const TOKEN_KEY = 'digi_karya_token';
const USER_KEY = 'digi_karya_user';
const STORE_KEY = 'digi_karya_store';

function readStoredToken() {
  const raw = localStorage.getItem(TOKEN_KEY);
  if (!raw || raw === 'undefined' || raw === 'null') {
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }
  return raw;
}

function readStoredJson(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw || raw === 'undefined' || raw === 'null') return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readStoredToken());
  const [user, setUser] = useState(() => readStoredJson(USER_KEY));
  const [store, setStoreState] = useState(() => readStoredJson(STORE_KEY));
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(readStoredToken()));
  const hasVerifiedOnMount = useRef(false);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(STORE_KEY);
    setToken(null);
    setUser(null);
    setStoreState(null);
    setIsCheckingAuth(false);
  }, []);

  const saveSession = useCallback((nextToken, nextUser, nextStore) => {
    if (!nextToken || !nextUser) {
      throw new Error('Data sesi dari server tidak lengkap.');
    }
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    if (nextStore) {
      localStorage.setItem(STORE_KEY, JSON.stringify(nextStore));
      setStoreState(nextStore);
    }
    setToken(nextToken);
    setUser(nextUser);
    setIsCheckingAuth(false);
  }, []);

  const updateStore = useCallback((nextStore) => {
    if (nextStore) {
      localStorage.setItem(STORE_KEY, JSON.stringify(nextStore));
      setStoreState(nextStore);
    }
  }, []);

  const verifySession = useCallback(async () => {
    const activeToken = readStoredToken();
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
    } catch (error) {
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 404 || !readStoredJson(USER_KEY)) {
        logout();
      }
      return false;
    } finally {
      setIsCheckingAuth(false);
    }
  }, [logout]);

  useEffect(() => {
    if (hasVerifiedOnMount.current) return;
    hasVerifiedOnMount.current = true;

    if (readStoredToken()) {
      verifySession();
    } else {
      setIsCheckingAuth(false);
    }
  }, [verifySession]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    const handleStorage = (e) => {
      if (e.key === null || (e.key === TOKEN_KEY && !e.newValue)) {
        logout();
        return;
      }
      if (e.key === TOKEN_KEY && e.newValue) {
        setToken(e.newValue);
        verifySession();
        return;
      }
      if (e.key === USER_KEY) {
        setUser(readStoredJson(USER_KEY));
      }
      if (e.key === STORE_KEY) {
        setStoreState(readStoredJson(STORE_KEY));
      }
    };

    window.addEventListener('kasus:unauthorized', handleUnauthorized);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('kasus:unauthorized', handleUnauthorized);
      window.removeEventListener('storage', handleStorage);
    };
  }, [logout, verifySession]);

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
