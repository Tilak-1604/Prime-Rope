import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AUTH_TOKEN_KEY, apiClient } from '@/services/api';
import { queryClient } from '@/lib/queryClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isChecking, setIsChecking] = useState(true);

  const checkSession = useCallback(async () => {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      setUser(null);
      setIsChecking(false);
      return;
    }

    try {
      const res = await apiClient.get('/auth/me');
      setUser(res?.data?.user || null);
    } catch {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      setUser(null);
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      queryClient.clear();
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () =>
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async ({ username, password }) => {
    const res = await apiClient.post('/auth/login', { username, password });
    const { token, user: nextUser } = res.data;
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      setUser(null);
      queryClient.clear();
    }
  }, []);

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
