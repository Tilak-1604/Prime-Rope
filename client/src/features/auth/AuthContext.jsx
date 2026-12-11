import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  apiClient,
  clearAuthToken,
  clearLegacyStoredTokens,
  getAuthToken,
  setAuthToken,
} from '@/services/api';
import { queryClient } from '@/lib/queryClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isChecking, setIsChecking] = useState(true);

  const clearLocalSession = useCallback(() => {
    clearAuthToken();
    setUser(null);
    queryClient.clear();
  }, []);

  const checkSession = useCallback(async () => {
    clearLegacyStoredTokens();
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setIsChecking(false);
      return;
    }

    try {
      const res = await apiClient.get('/auth/me');
      setUser(res?.data?.user || null);
    } catch {
      clearLocalSession();
    } finally {
      setIsChecking(false);
    }
  }, [clearLocalSession]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearLocalSession();
    };

    const handlePageHide = () => {
      clearLocalSession();
    };

    const handlePageShow = (event) => {
      if (event.persisted) {
        clearLocalSession();
      }
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [clearLocalSession]);

  const login = useCallback(async ({ username, password }) => {
    const res = await apiClient.post('/auth/login', { username, password });
    const { token, user: nextUser } = res.data;
    setAuthToken(token);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      clearLocalSession();
    }
  }, [clearLocalSession]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isChecking,
      login,
      logout,
    }),
    [user, isChecking, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
