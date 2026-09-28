import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { Paginated, Promotion, PromotionPayload, PromotionsQuery } from "../types/promotion";

export function usePromotions(query: PromotionsQuery = {}) {
  const { page = 1, limit = 20, isActive, search } = query;
  return useQuery({
    queryKey: ["promotions", page, limit, isActive, search],
    queryFn: () =>
      api
        .get<Paginated<Promotion>>("/admin/promotions", {
          params: { page, limit, isActive, search },
        })
        .then((response) => response.data),
    staleTime: 0,
  });
}

export function usePromotion(id: string) {
  return useQuery({
    queryKey: ["promotion", id],
    queryFn: () =>
      api.get<{ data: Promotion }>(`/admin/promotions/${id}`).then((response) => response.data.data),
    enabled: Boolean(id),
  });
}

export function useCreatePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PromotionPayload) =>
      api.post<{ data: Promotion }>("/admin/promotions", payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["promotions"] });
    },
  });
}

export function useUpdatePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & Partial<PromotionPayload>) =>
      api.patch<{ data: Promotion }>(`/admin/promotions/${id}`, payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["promotions"] });
      qc.invalidateQueries({ queryKey: ["promotion"] });
    },
  });
}

export function useDeletePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.delete(`/admin/promotions/${id}`).then(() => undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["promotions"] });
    },
  });
}