import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  Paginated,
  Promotion,
  PromotionPayload,
  PromotionsQuery,
  PublicPromotion,
} from "../types/promotion";

export function usePublicPromotions() {
  return useQuery({
    queryKey: ["public-promotions"],
    queryFn: () =>
      api.get<{ data: PublicPromotion[] }>("/promotions").then((r) => r.data.data),
    // Las promos cambian de vigencia con el horario y sus productos con el stock:
    // refrescamos seguido para no ofrecer combos sin disponibilidad.
    refetchInterval: 15_000,
    staleTime: 0,
  });
}

export function usePublicPromotion(id?: string) {
  return useQuery({
    queryKey: ["public-promotion", id],
    queryFn: () =>
      api.get<{ data: PublicPromotion }>(`/promotions/${id}`).then((r) => r.data.data),
    enabled: Boolean(id),
    retry: false,
  });
}

export function usePromotions(query: PromotionsQuery = {}) {
  const { page = 1, limit = 20, isActive, search, branchId } = query;
  return useQuery({
    queryKey: ["promotions", page, limit, isActive, search, branchId],
    queryFn: () =>
      api
        .get<Paginated<Promotion>>("/admin/promotions", {
          params: { page, limit, isActive, search, branchId },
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
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}

export function invalidatePromotionQueries(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["promotions"] });
  qc.invalidateQueries({ queryKey: ["promotion"] });
  qc.invalidateQueries({ queryKey: ["public-promotions"] });
  qc.invalidateQueries({ queryKey: ["public-promotion"] });
  // Los productos exponen promociones vigentes en sus tarjetas: al cambiar
  // una promo también cambian los precios/etiquetas que se muestran.
  qc.invalidateQueries({ queryKey: ["products"] });
  qc.invalidateQueries({ queryKey: ["product"] });
}

export function useCreatePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PromotionPayload) =>
      api.post<{ data: Promotion }>("/admin/promotions", payload).then((response) => response.data.data),
    onSuccess: () => {
      invalidatePromotionQueries(qc);
    },
  });
}

export function useUpdatePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & Partial<PromotionPayload>) =>
      api.patch<{ data: Promotion }>(`/admin/promotions/${id}`, payload).then((response) => response.data.data),
    onSuccess: () => {
      invalidatePromotionQueries(qc);
    },
  });
}

export function useDeletePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.delete(`/admin/promotions/${id}`).then(() => undefined),
    onSuccess: () => {
      invalidatePromotionQueries(qc);
    },
  });
}