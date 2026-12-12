import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import api from '../lib/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem('spendwise_token');
    if (!token) {
      setReady(true);
      return;
    }
    api
      .get<User>('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => {
        sessionStorage.removeItem('spendwise_token');
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      toast.error('Your session expired. Please sign in again.');
    };
    window.addEventListener('spendwise:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('spendwise:unauthorized', handleUnauthorized);
  }, []);

  const authenticate = useCallback(async (path: string, body: object) => {
    const { data } = await api.post<{ token: string; user: User }>(path, body);
    sessionStorage.setItem('spendwise_token', data.token);
    setUser(data.user);
  }, []);

  const login = useCallback(
    (email: string, password: string) => authenticate('/auth/login', { email, password }),
    [authenticate],
  );

  const register = useCallback(
    (name: string, email: string, password: string) =>
      authenticate('/auth/register', { name, email, password }),
    [authenticate],
  );

  const logout = useCallback(() => {
    sessionStorage.removeItem('spendwise_token');
    api.post('/auth/logout').catch(() => {});
    setUser(null);
  }, []);

  const updateUser = useCallback((next: User) => {
    setUser(next);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('Auth provider missing');
  return ctx;
}
