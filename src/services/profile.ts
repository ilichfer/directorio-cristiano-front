import api from './api';
import type { UserProfile } from './auth';

/** Perfil de emprendedor en la misma cuenta (specs/002, contracts/profile.md). */
export const profileService = {
  async activateEntrepreneur(): Promise<UserProfile> {
    const { data } = await api.post('/users/me/entrepreneur-profile', { acceptAgreement: true });
    return data;
  },

  /** "Mis datos": nombre, teléfono, zona y dirección (specs/003). */
  async updateContact(contact: { displayName: string; phone: string; zone: string; address?: string }): Promise<UserProfile> {
    const { data } = await api.put('/users/me/contact', contact);
    return data;
  },

  async deactivateEntrepreneur(): Promise<UserProfile> {
    const { data } = await api.delete('/users/me/entrepreneur-profile');
    return data;
  },
};
