import api from './api';
import type { AuthResponse, Role, User } from '../types';

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role?: Role;
  trackId?: string;
  cohortId?: string;
  track?: string;
  cohort?: string;
}

export interface GoogleAuthPayload {
  idToken?: string;
  email?: string;
  googleId?: string;
  fullName?: string;
  avatarUrl?: string;
}

export interface ForgotPasswordResponse {
  success?: boolean;
  message: string;
  resetToken?: string;
  expiresAt?: string;
}

export interface ResetPasswordPayload {
  newPassword: string;
  token?: string;
  email?: string;
}

export interface VerifyEmailPayload {
  token?: string;
  email?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface NormalizedAuthResponse extends AuthResponse {
  accessToken: string;
  refreshToken?: string;
  user: User;
}

/**
 * Universal helper to extract auth tokens and user profile
 * regardless of whether backend returns them top-level, under `data`, or under `tokens`.
 */
export const extractAuthPayload = (resData: unknown): NormalizedAuthResponse => {
  const payload = resData as {
    success?: boolean;
    message?: string;
    accessToken?: string;
    refreshToken?: string;
    user?: User;
    tokens?: { accessToken?: string; refreshToken?: string };
    data?: {
      accessToken?: string;
      refreshToken?: string;
      user?: User;
      tokens?: { accessToken?: string; refreshToken?: string };
    };
  };

  const accessToken =
    payload?.data?.accessToken ||
    payload?.data?.tokens?.accessToken ||
    payload?.accessToken ||
    payload?.tokens?.accessToken ||
    '';

  const refreshToken =
    payload?.data?.refreshToken ||
    payload?.data?.tokens?.refreshToken ||
    payload?.refreshToken ||
    payload?.tokens?.refreshToken ||
    undefined;

  const user = (payload?.data?.user || payload?.user || null) as User;

  return {
    success: payload?.success,
    message: payload?.message,
    accessToken,
    refreshToken,
    user,
    tokens: accessToken ? { accessToken, refreshToken: refreshToken || '' } : undefined,
    data: {
      accessToken,
      refreshToken,
      user,
    },
  };
};

export const authService = {
  /**
   * Log in user with email and password
   */
  login: async (email: string, password: string): Promise<NormalizedAuthResponse> => {
    const response = await api.post('/auth/login', { email, password });
    return extractAuthPayload(response.data);
  },

  /**
   * Register a new user
   */
  register: async (payload: RegisterPayload): Promise<NormalizedAuthResponse> => {
    const response = await api.post('/auth/register', payload);
    return extractAuthPayload(response.data);
  },

  /**
   * Authenticate via Google OAuth / ID token (POST /api/auth/google)
   */
  loginWithGoogle: async (payload: {
    idToken?: string;
    email?: string;
    googleId?: string;
    fullName?: string;
    avatarUrl?: string;
  }): Promise<NormalizedAuthResponse> => {
    const response = await api.post('/auth/google', payload);
    const normalized = extractAuthPayload(response.data);
    if (normalized.accessToken) {
      localStorage.setItem('accessToken', normalized.accessToken);
    }
    if (normalized.refreshToken) {
      localStorage.setItem('refreshToken', normalized.refreshToken);
    }
    if (normalized.user) {
      localStorage.setItem('user', JSON.stringify(normalized.user));
    }
    window.dispatchEvent(new CustomEvent('auth:login', { detail: normalized }));
    return normalized;
  },

  /**
   * Log out user from server session and clear local tokens
   */
  logout: async (): Promise<void> => {
    try {
      const refreshToken =
        localStorage.getItem('refreshToken') || localStorage.getItem('refresh_token');
      await api.post('/auth/logout', { refreshToken });
    } catch (error) {
      console.warn('Logout API notification failed, continuing local clear', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    }
  },

  /**
   * Manually exchange refreshToken for a new accessToken
   */
  refreshToken: async (token: string): Promise<{ accessToken: string; refreshToken?: string }> => {
    const response = await api.post('/auth/refresh', { refreshToken: token });
    const resData = response.data as {
      accessToken?: string;
      refreshToken?: string;
      data?: { accessToken?: string; refreshToken?: string };
    };

    const accessToken =
      resData?.data?.accessToken || resData?.accessToken || '';
    const refreshToken =
      resData?.data?.refreshToken || resData?.refreshToken;

    return {
      accessToken,
      refreshToken,
    };
  },

  /**
   * Request password reset link / token
   */
  forgotPassword: async (email: string): Promise<ForgotPasswordResponse> => {
    const response = await api.post<ForgotPasswordResponse>('/auth/forgot-password', { email });
    return response.data;
  },

  /**
   * Reset user password using token or email fallback
   */
  resetPassword: async (payload: ResetPasswordPayload): Promise<{ message: string; success?: boolean }> => {
    const response = await api.post<{ message: string; success?: boolean }>('/auth/reset-password', payload);
    return response.data;
  },

  /**
   * Verify email address with verification token or email
   */
  verifyEmail: async (payload: VerifyEmailPayload): Promise<{ message: string; success?: boolean }> => {
    const response = await api.post<{ message: string; success?: boolean }>('/auth/verify-email', payload);
    return response.data;
  },

  /**
   * Change password for authenticated user
   */
  changePassword: async (payload: ChangePasswordPayload): Promise<{ message: string; success?: boolean }> => {
    const response = await api.post<{ message: string; success?: boolean }>('/auth/change-password', payload);
    return response.data;
  },
};

export default authService;
