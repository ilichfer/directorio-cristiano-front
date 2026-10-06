import api from './api';
import type { User } from '../types';

export interface AuthResponse {
  userId: string;
  email: string;
  displayName: string;
  token: string;
  refreshToken: string;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  userType: 'buyer' | 'entrepreneur';
  isEntrepreneur: boolean;
  isModerator: boolean;
  entrepreneurAgreementAt: string | null;
  isVerified: boolean;
  pastoralVerification: boolean;
  church: string | null;
  pastorName: string | null;
  verificationStep: string;
  authProvider: 'local' | 'google' | 'google_demo';
}

/** Arma el usuario de sesión desde el perfil del backend (única fuente de sus perfiles y permisos). */
export function profileToUser(profile: UserProfile): User {
  return {
    id: profile.id,
    email: profile.email,
    displayName: profile.displayName,
    userType: profile.userType,
    isEntrepreneur: profile.isEntrepreneur,
    isModerator: profile.isModerator,
    entrepreneurAgreementAt: profile.entrepreneurAgreementAt ?? undefined,
    isVerified: profile.isVerified,
    pastoralVerification: profile.pastoralVerification,
    verificationStep: profile.verificationStep as User["verificationStep"],
    church: profile.church || undefined,
    pastorName: profile.pastorName || undefined,
    authProvider: profile.authProvider,
  };
}

export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  },

  async register(params: {
    email: string;
    password: string;
    displayName: string;
    userType: 'buyer' | 'entrepreneur';
    acceptAgreement?: boolean;
    church?: string;
    pastorName?: string;
  }): Promise<AuthResponse> {
    const { data } = await api.post('/auth/register', params);
    return data;
  },

  async refresh(refreshToken: string): Promise<AuthResponse> {
    const { data } = await api.post('/auth/refresh', { refreshToken });
    return data;
  },

  async getProfile(): Promise<UserProfile> {
    const { data } = await api.get('/auth/me');
    return data;
  },

  async loginWithGoogle(params: {
    idToken?: string;
    demoEmail?: string;
    demoDisplayName?: string;
    userType?: 'buyer' | 'entrepreneur';
    acceptAgreement?: boolean;
  }): Promise<AuthResponse> {
    const { data } = await api.post('/auth/google', params);
    return data;
  },
};
