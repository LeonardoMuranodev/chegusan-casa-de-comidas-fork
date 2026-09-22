import { api } from './api';

export interface CreateClaimPayload {
  type: string;
  subject: string;
  description: string;
  orderNumber?: string | null;
  guestName?: string | null;
  guestEmail?: string | null;
  guestPhone?: string | null;
}

export interface ClaimItem {
  id: string;
  userId: string | null;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  type: string;
  orderNumber: string | null;
  subject: string;
  description: string;
  status: 'PENDIENTE' | 'EN_REVISION' | 'RESUELTO' | 'DESESTIMADO';
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    avatar_url?: string | null;
  } | null;
}

export interface ClaimsListResponse {
  claims: ClaimItem[];
  total: number;
  limit: number;
  offset: number;
}

export const createClaim = async (data: CreateClaimPayload) => {
  const response = await api.post('/claims', data);
  return response.data;
};

export const getAdminClaims = async (params?: {
  status?: string;
  type?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<ClaimsListResponse> => {
  const response = await api.get('/admin/claims', { params });
  return response.data;
};

export const getAdminClaimById = async (id: string): Promise<ClaimItem> => {
  const response = await api.get(`/admin/claims/${id}`);
  return response.data;
};

export const updateAdminClaimStatus = async (
  id: string,
  data: { status: string; adminNotes?: string | null }
) => {
  const response = await api.patch(`/admin/claims/${id}/status`, data);
  return response.data;
};
