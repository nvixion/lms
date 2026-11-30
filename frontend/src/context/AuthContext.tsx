import React, { useState, useEffect, useCallback } from 'react';
import type { User, Role } from '../types';
import { AuthContext, type LoginCredentialsPayload } from './authContextDef';
import { userService } from '../services/user.service';
import { authService, type GoogleAuthPayload, type NormalizedAuthResponse } from '../services/auth.service';

const getInitialUser = (): User | null => {
  const saved = localStorage.getItem('user');
  if (saved) {
    try {
      return JSON.parse(saved) as User;
    } catch {
      localStorage.removeItem('user');
    }
  }
  return null;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(getInitialUser);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('access_token');
    return Boolean(token);
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('access_token');
    return Boolean(token);
  });

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      setIsLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const freshUser = await userService.getMe();
      if (freshUser && typeof freshUser === 'object') {
        setUser(freshUser);
        localStorage.setItem('user', JSON.stringify(freshUser));
      }
    } catch (error) {
      console.error('Failed to refresh user profile:', error);
      throw error;
    }
  }, []);

  /**
   * Universal login handler: extracts accessToken, refreshToken, and user
   * whether they are nested under data, tokens, or top-level.
   */
  const login = useCallback((payload: LoginCredentialsPayload) => {
    const accessToken =
      payload?.data?.accessToken ||
      payload?.data?.tokens?.accessToken ||
      payload?.accessToken ||
      payload?.tokens?.accessToken;

    const refreshToken =
      payload?.data?.refreshToken ||
      payload?.data?.tokens?.refreshToken ||
      payload?.refreshToken ||
      payload?.tokens?.refreshToken;

    const userData = (payload?.data?.user || payload?.user || null) as User | null;

    if (accessToken) {
      localStorage.setItem('accessToken', accessToken);
    }
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
    }
    if (userData) {
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      setIsAuthenticated(true);
    } else if (accessToken) {
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let isSubscribed = true;

    const hydrateSession = async () => {
      const token = localStorage.getItem('accessToken') || localStorage.getItem('access_token');
      if (!token) {
        if (isSubscribed) {
          setIsLoading(false);
          setIsAuthenticated(false);
        }
        return;
      }

      try {
        const me = await userService.getMe();
        if (isSubscribed && me) {
          setUser(me);
          setIsAuthenticated(true);
          localStorage.setItem('user', JSON.stringify(me));
        }
      } catch (err) {
        console.warn('Session hydration failed:', err);
        if (isSubscribed) {
          setUser(null);
          setIsAuthenticated(false);
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    };

    void hydrateSession();

    const handleAuthLogout = () => {
      if (isSubscribed) {
        setUser(null);
        setIsAuthenticated(false);
        setIsLoading(false);
      }
    };

    const handleAuthLogin = (event: Event) => {
      const customEvent = event as CustomEvent<NormalizedAuthResponse>;
      if (isSubscribed && customEvent.detail) {
        login(customEvent.detail);
      }
    };

    window.addEventListener('auth:logout', handleAuthLogout);
    window.addEventListener('auth:login', handleAuthLogin);

    return () => {
      isSubscribed = false;
      window.removeEventListener('auth:logout', handleAuthLogout);
      window.removeEventListener('auth:login', handleAuthLogin);
    };
  }, [login]);

  const loginWithGoogle = useCallback(
    async (payload: GoogleAuthPayload) => {
      const res = await authService.loginWithGoogle(payload);
      login(res);
      return res;
    },
    [login]
  );

  const role: Role | null = user?.role || null;
  const isIntern = role === 'INTERN';
  const isMentor = role === 'MENTOR';
  const isReviewer = role === 'REVIEWER';
  const isAdmin = role === 'ADMIN';

  const hasRole = useCallback(
    (roles: Role[]) => {
      if (!role) return false;
      return roles.includes(role);
    },
    [role]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isLoading,
        isIntern,
        isMentor,
        isReviewer,
        isAdmin,
        hasRole,
        login,
        logout,
        refreshUser,
        loginWithGoogle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
