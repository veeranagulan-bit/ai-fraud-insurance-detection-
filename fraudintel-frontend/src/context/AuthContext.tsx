import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import * as api from '../api/endpoints';

interface AuthUser {
  username: string;
  display_name: string;
  role: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem('fraudintel_user');
    return raw ? JSON.parse(raw) : null;
  });

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.login(username, password);
    const u = { username: res.username, display_name: res.display_name, role: res.role };
    localStorage.setItem('fraudintel_token', res.token);
    localStorage.setItem('fraudintel_user', JSON.stringify(u));
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    api.logout().catch(() => {});
    localStorage.removeItem('fraudintel_token');
    localStorage.removeItem('fraudintel_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
