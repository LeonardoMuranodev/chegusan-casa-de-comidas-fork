import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  BranchIngredientItem,
  BranchIngredientsQuery,
  BranchIngredientsResponse,
  BranchProductItem,
  BranchStockQuery,
  BranchStockResponse,
  UpdateBranchIngredientPayload,
  UpdateBranchStockPayload,
} from "../types/branchStock";

export function useBranchStock(branchId: string, query: BranchStockQuery = {}) {
  const { page = 1, limit = 20, categoryId, lowStock, outOfStock, optimalStock, search } = query;

  return useQuery({
    queryKey: ["branch-stock", branchId, page, limit, categoryId, lowStock, outOfStock, optimalStock, search],
    queryFn: () =>
      api
        .get<BranchStockResponse>(`/admin/branches/${branchId}/stock`, {
          params: {
            page,
            limit,
            categoryId: categoryId || undefined,
            lowStock: lowStock ? "true" : undefined,
            outOfStock: outOfStock ? "true" : undefined,
            optimalStock: optimalStock ? "true" : undefined,
            search: search || undefined,
          },
        })
        .then((response) => response.data),
    enabled: Boolean(branchId),
    staleTime: 5_000,
  });
}

export function useUpdateBranchStock(branchId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      payload,
    }: {
      productId: string;
      payload: UpdateBranchStockPayload;
    }) =>
      api
        .put<{ data: BranchProductItem }>(`/admin/branches/${branchId}/stock/${productId}`, payload)
        .then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branch-stock", branchId] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["promotion-product-options"] });
    },
  });
}

export function useBranchIngredients(
  branchId: string,
  query: BranchIngredientsQuery = {},
) {
  const { page = 1, limit = 50, lowStock, outOfStock, optimalStock, search } = query;

  return useQuery({
    queryKey: [
      "branch-ingredients",
      branchId,
      page,
      limit,
      lowStock,
      outOfStock,
      optimalStock,
      search,
    ],
    queryFn: () =>
      api
        .get<BranchIngredientsResponse>(`/admin/branches/${branchId}/ingredients`, {
          params: {
            page,
            limit,
            lowStock: lowStock ? "true" : undefined,
            outOfStock: outOfStock ? "true" : undefined,
            optimalStock: optimalStock ? "true" : undefined,
            search: search || undefined,
          },
        })
        .then((response) => response.data),
    enabled: Boolean(branchId),
    staleTime: 5_000,
  });
}

export function useUpdateBranchIngredient(branchId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      ingredientId,
      payload,
    }: {
      ingredientId: string;
      payload: UpdateBranchIngredientPayload;
    }) =>
      api
        .put<{ data: BranchIngredientItem }>(
          `/admin/branches/${branchId}/ingredients/${ingredientId}`,
          payload,
        )
        .then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branch-ingredients", branchId] });
      qc.invalidateQueries({ queryKey: ["branch-stock", branchId] });
      qc.invalidateQueries({ queryKey: ["ingredients"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["promotion-product-options"] });
    },
  });
}
