import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  branchId: string | null;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderAmount: number;
  maxUsesGlobal: number | null;
  currentUses: number;
  maxUsesPerUser: number;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CouponListResponse {
  data: Coupon[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CouponQuery {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: string;
  branchId?: string;
}

export interface CreateCouponPayload {
  code: string;
  description?: string | null;
  branchId?: string | null;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderAmount?: number;
  maxUsesGlobal?: number | null;
  maxUsesPerUser?: number;
  startDate?: string | null;
  endDate?: string | null;
  isActive?: boolean;
}

export type UpdateCouponPayload = Partial<CreateCouponPayload>;

export interface ValidateCouponPayload {
  code: string;
  subtotal: number;
  branchId?: string;
}

export interface ValidateCouponResponse {
  valid: boolean;
  coupon: {
    id: string;
    code: string;
    description: string | null;
    discountType: "percentage" | "fixed";
    discountValue: number;
    minOrderAmount: number;
  };
  calculatedDiscount: number;
  message: string;
}

export function useCoupons(query: CouponQuery = {}) {
  const params = new URLSearchParams();
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  if (query.search) params.set("search", query.search);
  if (query.isActive !== undefined && query.isActive !== "") {
    params.set("isActive", query.isActive);
  }

  return useQuery({
    queryKey: ["admin-coupons", query],
    queryFn: () =>
      api.get<{ data: CouponListResponse }>(`/admin/coupons?${params.toString()}`).then((res) => res.data.data),
  });
}

export function useCoupon(id?: string) {
  return useQuery({
    queryKey: ["admin-coupon", id],
    queryFn: () => api.get<{ data: Coupon }>(`/admin/coupons/${id}`).then((res) => res.data.data),
    enabled: Boolean(id),
  });
}

export function useCreateCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCouponPayload) =>
      api.post<{ data: Coupon }>("/admin/coupons", payload).then((res) => res.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
  });
}

export function useUpdateCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCouponPayload }) =>
      api.put<{ data: Coupon }>(`/admin/coupons/${id}`, payload).then((res) => res.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
  });
}

export function useToggleCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.patch<{ data: Coupon }>(`/admin/coupons/${id}/toggle`).then((res) => res.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
  });
}

export function useDeleteCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.delete<{ data: { id: string; deleted: boolean; deactivated: boolean; message: string } }>(
        `/admin/coupons/${id}`
      ).then((res) => res.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
  });
}

export async function validateCoupon(payload: ValidateCouponPayload): Promise<ValidateCouponResponse> {
  const res = await api.post<{ data: ValidateCouponResponse }>("/coupons/validate", payload);
  return res.data.data;
}
