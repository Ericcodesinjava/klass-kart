import React, { createContext, useContext, useEffect, useState } from 'react';

export type AuthUser = {
  id: string;
  email: string;
  name?: string;
  role?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean; // hydration in progress
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Hydrate from localStorage once on app load to avoid flicker
  useEffect(() => {
    try {
      const rawToken = localStorage.getItem('token');
      const rawUser = localStorage.getItem('user');
      if (rawToken && rawUser) {
        setToken(rawToken);
        try {
          setUser(JSON.parse(rawUser));
        } catch (e) {
          setUser(null);
        }
      }
    } catch (e) {
      // ignore
    } finally {
      setLoading(false);
    }

    // keep cross-tab sync: when other tabs change auth we update state
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'token' || e.key === 'user') {
        const rawToken = localStorage.getItem('token');
        const rawUser = localStorage.getItem('user');
        setToken(rawToken);
        if (rawUser) {
          try { setUser(JSON.parse(rawUser)); } catch { setUser(null); }
        } else {
          setUser(null);
        }
      }
    };

    // same-tab notification: other parts of the app dispatch 'user:changed' event
    // (login/logout already dispatch this). Listen and resync from localStorage.
    const onUserChanged = () => {
      try {
        const rawToken = localStorage.getItem('token');
        const rawUser = localStorage.getItem('user');
        setToken(rawToken);
        if (rawUser) {
          try { setUser(JSON.parse(rawUser)); } catch { setUser(null); }
        } else {
          setUser(null);
        }
      } catch {
        setToken(null);
        setUser(null);
      }
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener('user:changed', onUserChanged as EventListener);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('user:changed', onUserChanged as EventListener);
    };
  }, []);

  const login = (newToken: string, newUser: AuthUser) => {
    // write storage and update context state
    try {
      localStorage.setItem('token', newToken);
      localStorage.setItem('userId', newUser.id || '');
      localStorage.setItem('user', JSON.stringify(newUser));
      if (newUser.role) localStorage.setItem('role', newUser.role);
    } catch (e) {}
    setToken(newToken);
    setUser(newUser);
    // notify same-tab listeners if any
    try { window.dispatchEvent(new Event('user:changed')); } catch {}
  };

  const logout = () => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('userId');
      localStorage.removeItem('role');
    } catch (e) {}
    setToken(null);
    setUser(null);
    try { window.dispatchEvent(new Event('user:changed')); } catch {}
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export default AuthContext;
