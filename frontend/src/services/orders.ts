import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, api } from "./api";

export interface OrderDto {
  id: string;
  total: number;
  currentStatus: string;
  paymentMethod: string | null;
  creationDate: string;
  createdAt: string;
  updatedAt: string;
  orderDetails?: {
    id: string;
    quantity: number;
    unitPrice: number;
    observations: string | null;
    product?: { id: string; name: string; price: number };
  }[];
  statusHistories?: { id: string; status: string; dateTime: string }[];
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
      if (err instanceof ApiError && err.status === 404) return false;
      return count < 2;
    },
  });
}
