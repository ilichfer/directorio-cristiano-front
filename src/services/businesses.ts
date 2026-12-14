import api from './api';
import type { BusinessStatus } from '../types';

export interface ServiceRequest {
  /** Con id: servicio existente; sin id: servicio nuevo (specs/002, research R4). */
  id?: string;
  name: string;
  price?: string;
  description?: string;
}

/** Solo el nombre es obligatorio al guardar; la completitud se valida al enviar a revisión. */
export interface BusinessRequest {
  name: string;
  category?: string;
  zone?: string;
  description?: string;
  slogan?: string;
  logoUrl?: string;
  coverUrl?: string;
  values?: string[];
  contactPhone?: string;
  contactWhatsapp?: string;
  contactEmail?: string;
  contactWebsite?: string;
  contactAddress?: string;
  services?: ServiceRequest[];
}

/** Lo que el backend propone publicar (business_change_requests.proposed). */
export interface ProposedChanges {
  name?: string | null;
  category?: string | null;
  zone?: string | null;
  description?: string | null;
  slogan?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  values?: string[];
  contactPhone?: string | null;
  contactWhatsapp?: string | null;
  contactEmail?: string | null;
  contactWebsite?: string | null;
  contactAddress?: string | null;
  services?: { id: string | null; name: string | null; price?: string | null; description: string | null }[];
}

/** Vista del dueño: la ficha más su estado de moderación (contracts/owner-businesses.md). */
export interface OwnerBusinessResponse extends BusinessResponse {
  publishedAt: string | null;
  suspensionReason: string | null;
  pendingRequest: {
    id: string;
    type: "new_business" | "update";
    submittedAt: string;
    proposed: ProposedChanges;
  } | null;
  lastRejection: {
    id: string;
    reason: string;
    reviewedAt: string;
    proposed: ProposedChanges;
  } | null;
  appliedImmediately: string[];
  /** Solicitudes de servicio sin responder (specs/003). */
  newRequestsCount: number;
}

export interface ServiceResponse {
  id: string;
  name: string;
  price?: string;
  description?: string;
  sortOrder: number;
}

export interface BusinessResponse {
  id: string;
  ownerId: string | null;
  ownerName: string;
  name: string;
  category: string;
  zone: string;
  description: string;
  slogan?: string;
  logoUrl?: string;
  coverUrl?: string;
  rating: number;
  featured: boolean;
  values: string[];
  /** Sin sesión, los contactos vienen en null y contactLocked = true (FR-026). */
  contactLocked: boolean;
  contactPhone: string | null;
  contactWhatsapp: string | null;
  contactEmail: string | null;
  contactWebsite?: string | null;
  contactAddress: string | null;
  services: ServiceResponse[];
  reviewsCount: number;
  status: BusinessStatus;
  createdAt: string;
}

export interface ReviewResponse {
  id: string;
  businessId: string;
  userId: string | null;
  authorName: string;
  rating: number;
  comment: string;
  honesty: number;
  quality: number;
  punctuality: number;
  kindness: number;
  verifiedClient: boolean;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export const businessService = {
  async getAll(params?: {
    search?: string;
    category?: string;
    zone?: string;
    page?: number;
    size?: number;
    sortBy?: string;
    sortDir?: string;
  }): Promise<PageResponse<BusinessResponse>> {
    const { data } = await api.get('/businesses', { params });
    return data;
  },

  async getById(id: string): Promise<BusinessResponse> {
    const { data } = await api.get(`/businesses/${id}`);
    return data;
  },

  async getMine(): Promise<OwnerBusinessResponse[]> {
    const { data } = await api.get('/businesses/mine');
    return data;
  },

  async create(request: BusinessRequest): Promise<OwnerBusinessResponse> {
    const { data } = await api.post('/businesses', request);
    return data;
  },

  async update(id: string, request: BusinessRequest): Promise<OwnerBusinessResponse> {
    const { data } = await api.put(`/businesses/${id}`, request);
    return data;
  },

  /** Envía un borrador a revisión. Si faltan datos, el error trae `missing`. */
  async submit(id: string): Promise<OwnerBusinessResponse> {
    const { data } = await api.post(`/businesses/${id}/submit`);
    return data;
  },

  async cancelChangeRequest(id: string): Promise<OwnerBusinessResponse> {
    const { data } = await api.delete(`/businesses/${id}/change-request`);
    return data;
  },

  async pause(id: string): Promise<OwnerBusinessResponse> {
    const { data } = await api.post(`/businesses/${id}/pause`);
    return data;
  },

  async resume(id: string): Promise<OwnerBusinessResponse> {
    const { data } = await api.post(`/businesses/${id}/resume`);
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/businesses/${id}`);
  },

  async addReview(
    businessId: string,
    review: {
      authorName: string;
      rating: number;
      comment: string;
      honesty: number;
      quality: number;
      punctuality: number;
      kindness: number;
    },
  ): Promise<ReviewResponse> {
    const { data } = await api.post(`/businesses/${businessId}/reviews`, review);
    return data;
  },

  async getReviews(
    businessId: string,
    page = 0,
    size = 10,
  ): Promise<PageResponse<ReviewResponse>> {
    const { data } = await api.get(`/businesses/${businessId}/reviews`, {
      params: { page, size },
    });
    return data;
  },
};
