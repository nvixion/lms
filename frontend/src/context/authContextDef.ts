import { createContext } from 'react';
import type { User, Role } from '../types';
import type { GoogleAuthPayload, NormalizedAuthResponse } from '../services/auth.service';

export interface LoginCredentialsPayload {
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
}

export interface AuthContextType {
  user: User | null;
  role: Role | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isIntern: boolean;
  isMentor: boolean;
  isReviewer: boolean;
  isAdmin: boolean;
  hasRole: (roles: Role[]) => boolean;
  login: (data: LoginCredentialsPayload) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  loginWithGoogle: (payload: GoogleAuthPayload) => Promise<NormalizedAuthResponse>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
