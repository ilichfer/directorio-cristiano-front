import api from './api';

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
  isVerified: boolean;
  pastoralVerification: boolean;
  church: string | null;
  pastorName: string | null;
  verificationStep: string;
  authProvider: 'local' | 'google' | 'google_demo';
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
  }): Promise<AuthResponse> {
    const { data } = await api.post('/auth/google', params);
    return data;
  },
};
