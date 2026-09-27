import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, api } from "./api";
import type { Paginated } from "../types/user";

export interface OrderDto {
  id: string;
  total: number;
  discount: number;
  currentStatus: string;
  paymentMethod: string | null;
  creationDate: string;
  createdAt: string;
  updatedAt: string;
  branchId?: string;
  addressId?: string | null;
  deliveryAddress?: string | null;
  branch?: { id: string; name: string; addressText: string } | null;
  user?: { id: string; first_name: string; last_name: string; email: string; address?: string | null } | null;
  orderDetails?: {
    id: string;
    quantity: number;
    unitPrice: number;
    observations: string | null;
    product?: { id: string; name: string; price: number };
  }[];
  statusHistories?: { id: string; status: string; dateTime: string }[];
}

export interface AdminOrderDto extends OrderDto {
  user?: { id: string; first_name: string; last_name: string; email: string; address?: string | null };
  branch?: { id: string; name: string; addressText: string } | null;
}

export interface AdminOrdersQuery {
  page?: number;
  limit?: number;
  status?: string;
  branchId?: string;
  search?: string;
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      items: {
        productId: string;
        quantity: number;
        observations?: string | null;
      }[];
      paymentMethod?: string | null;
      branchId?: string | null;
      addressId?: string | null;
      deliveryAddress?: string | null;
      userId?: string | null;
    }) =>
      api.post<{ data: OrderDto }>("/orders", payload).then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orderStats"] });
    },
  });
}

export function useOrders(page = 1, limit = 20, status?: string) {
  return useQuery({
    queryKey: ["orders", page, limit, status],
    queryFn: () =>
      api
        .get<{
          data: OrderDto[];
          pagination: unknown;
        }>("/orders", { params: { page, limit, status } })
        .then((r) => r.data),
    staleTime: 0,
  });
}

export function useOrderStats() {
  return useQuery({
    queryKey: ["orderStats"],
    queryFn: () =>
      api
        .get<{
          data: {
            totalOrders: number;
            totalSpent: number;
            averageTicket: number;
            favoriteProduct: string;
          };
        }>("/orders/stats")
        .then((r) => r.data.data),
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ["order", id],
    queryFn: () =>
      api.get<{ data: OrderDto }>(`/orders/${id}`).then((r) => r.data.data),
    enabled: Boolean(id),
    retry: (count, err) => {
      if (err instanceof ApiError && (err.status === 404 || err.status === 403)) return false;
      return count < 2;
    },
  });
}

export function useAdminOrders(query: AdminOrdersQuery = {}) {
  const { page = 1, limit = 20, status, branchId, search } = query;
  return useQuery({
    queryKey: ["adminOrders", page, limit, status, branchId, search],
    queryFn: () =>
      api
        .get<Paginated<AdminOrderDto>>("/orders", {
          params: { page, limit, status, branchId, search },
        })
        .then((r) => r.data),
    staleTime: 0,
  });
}
