import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  BranchProductItem,
  BranchStockQuery,
  BranchStockResponse,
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
