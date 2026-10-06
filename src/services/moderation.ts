import api from './api';
import type { BusinessStatus } from '../types';
import type { PageResponse } from './businesses';

/** Moderación (specs/002, contracts/moderation.md). Requiere el permiso de moderador. */

export type ChangeRequestType = 'new_business' | 'update';
export type ChangeRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface ModerationInboxItem {
  id: string;
  type: ChangeRequestType;
  businessId: string;
  businessName: string;
  category: string | null;
  ownerName: string;
  submittedAt: string;
  daysWaiting: number;
  overdue: boolean;
  ownRequest: boolean;
}

/** Negocio listado por estado para el moderador (pestaña "Suspendidos"). */
export interface ModeratedBusinessItem {
  businessId: string;
  businessName: string;
  category: string | null;
  ownerName: string;
  status: BusinessStatus;
  suspensionReason: string | null;
  updatedAt: string;
  ownBusiness: boolean;
}

export interface FieldChange {
  field: string;
  label: string;
  before: string | null;
  after: string | null;
}

export interface ChangeRequestDetail {
  id: string;
  type: ChangeRequestType;
  status: ChangeRequestStatus;
  version: number;
  business: { id: string; name: string; status: BusinessStatus };
  submittedBy: { id: string; displayName: string };
  submittedAt: string;
  ownRequest: boolean;
  rejectionReason: string | null;
  reviewedAt: string | null;
  changes: FieldChange[];
}

export interface ModerationEvent {
  action: 'submitted' | 'resubmitted' | 'approved' | 'rejected' | 'cancelled'
    | 'suspended' | 'reactivated' | 'paused' | 'resumed';
  actor: string;
  reason: string | null;
  changeRequestId: string | null;
  createdAt: string;
}

/**
 * El emprendedor cambió la solicitud mientras se revisaba (409): trae la versión actual para
 * volver a mostrarla en vez de decidir sobre algo que nadie vio (FR-020).
 */
export class StaleRequestError extends Error {
  constructor(message: string, public current: ChangeRequestDetail) {
    super(message);
  }
}

const decide = async (path: string, body: object): Promise<ChangeRequestDetail> => {
  try {
    const { data } = await api.post(path, body);
    return data;
  } catch (err: any) {
    const data = err?.response?.data;
    if (err?.response?.status === 409 && data?.current) {
      throw new StaleRequestError(data.error, data.current);
    }
    throw err;
  }
};

export const moderationService = {
  async getInbox(status: ChangeRequestStatus = 'pending', page = 0, size = 50): Promise<PageResponse<ModerationInboxItem>> {
    const { data } = await api.get('/moderation/requests', { params: { status, page, size } });
    return data;
  },

  async getRequest(id: string): Promise<ChangeRequestDetail> {
    const { data } = await api.get(`/moderation/requests/${id}`);
    return data;
  },

  approve(id: string, expectedVersion: number): Promise<ChangeRequestDetail> {
    return decide(`/moderation/requests/${id}/approve`, { expectedVersion });
  },

  reject(id: string, expectedVersion: number, reason: string): Promise<ChangeRequestDetail> {
    return decide(`/moderation/requests/${id}/reject`, { expectedVersion, reason });
  },

  async listBusinesses(status: BusinessStatus, page = 0, size = 50): Promise<PageResponse<ModeratedBusinessItem>> {
    const { data } = await api.get('/moderation/businesses', { params: { status, page, size } });
    return data;
  },

  async suspend(businessId: string, reason: string): Promise<void> {
    await api.post(`/moderation/businesses/${businessId}/suspend`, { reason });
  },

  async reactivate(businessId: string): Promise<void> {
    await api.post(`/moderation/businesses/${businessId}/reactivate`);
  },

  async getHistory(businessId: string): Promise<ModerationEvent[]> {
    const { data } = await api.get(`/moderation/businesses/${businessId}/history`);
    return data;
  },
};
