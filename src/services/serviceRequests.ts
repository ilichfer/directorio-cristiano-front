import api from './api';
import { ServiceRequest, ServiceRequestStatus } from '../types';

/** Solicitudes de servicio (specs/003, contracts/api.md). */
export const serviceRequestService = {
  async create(businessId: string, request: { serviceIds: string[]; message: string; preferredDate?: string }): Promise<ServiceRequest> {
    const { data } = await api.post(`/businesses/${businessId}/service-requests`, request);
    return data;
  },

  async mine(): Promise<ServiceRequest[]> {
    const { data } = await api.get('/service-requests/mine');
    return data;
  },

  async cancel(request: ServiceRequest): Promise<ServiceRequest> {
    const { data } = await api.post(`/service-requests/${request.id}/cancel`, { expectedVersion: request.version });
    return data;
  },

  async forBusiness(businessId: string, status?: ServiceRequestStatus): Promise<ServiceRequest[]> {
    const { data } = await api.get(`/businesses/${businessId}/service-requests`, { params: status ? { status } : {} });
    return data;
  },

  async accept(request: ServiceRequest): Promise<ServiceRequest> {
    const { data } = await api.post(`/service-requests/${request.id}/accept`, { expectedVersion: request.version });
    return data;
  },

  async reject(request: ServiceRequest, reason: string): Promise<ServiceRequest> {
    const { data } = await api.post(`/service-requests/${request.id}/reject`, { expectedVersion: request.version, reason });
    return data;
  },

  async complete(request: ServiceRequest): Promise<ServiceRequest> {
    const { data } = await api.post(`/service-requests/${request.id}/complete`, { expectedVersion: request.version });
    return data;
  },
};

/** Mensaje del backend o uno por defecto. */
export function apiError(err: any, fallback: string): string {
  return err?.response?.data?.error || fallback;
}
