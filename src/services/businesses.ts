import api from './api';
import type { BusinessStatus } from '../types';

export interface ServiceRequest {
  name: string;
  price?: string;
  description?: string;
}

export interface BusinessRequest {
  name: string;
  category: string;
  zone: string;
  description: string;
  slogan?: string;
  logoUrl?: string;
  coverUrl?: string;
  values?: string[];
  contactPhone: string;
  contactWhatsapp: string;
  contactEmail: string;
  contactWebsite?: string;
  contactAddress: string;
  services?: ServiceRequest[];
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

  async getMine(): Promise<BusinessResponse[]> {
    const { data } = await api.get('/businesses/mine');
    return data;
  },

  async create(request: BusinessRequest): Promise<BusinessResponse> {
    const { data } = await api.post('/businesses', request);
    return data;
  },

  async update(id: string, request: BusinessRequest): Promise<BusinessResponse> {
    const { data } = await api.put(`/businesses/${id}`, request);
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
