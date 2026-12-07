'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  api,
  jsonBody,
  refreshSession,
  setAccessToken,
} from '@/lib/api';
import type { AuthResponse, User } from '@/lib/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    email: string;
    username: string;
    displayName: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const reloadUser = useCallback(async () => {
    const currentUser = await api<User>('/users/me');
    setUser(currentUser);
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const token = await refreshSession();

        if (token && active) {
          const currentUser = await api<User>('/users/me');

          if (active) setUser(currentUser);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  async function authenticate(path: string, data: unknown) {
    const result = await api<AuthResponse>(path, {
      method: 'POST',
      body: jsonBody(data),
    });

    queryClient.clear();
    setAccessToken(result.accessToken);
    await reloadUser();
  }

  async function login(email: string, password: string) {
    await authenticate('/auth/login', { email, password });
  }

  async function register(data: {
    email: string;
    username: string;
    displayName: string;
    password: string;
  }) {
    await authenticate('/auth/register', data);
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    setAccessToken(null);
    setUser(null);
    queryClient.clear();
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        reloadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth requires AuthProvider');
  }

  return context;
}