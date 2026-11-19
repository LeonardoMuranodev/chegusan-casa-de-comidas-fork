import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  Ingredient,
  IngredientPayload,
  IngredientsQuery,
  IngredientsResponse,
} from "../types/ingredient";

export function useIngredients(query: IngredientsQuery = {}) {
  const { page = 1, limit = 100, search, isActive } = query;
  return useQuery({
    queryKey: ["ingredients", page, limit, search, isActive],
    queryFn: () =>
      api
        .get<IngredientsResponse>("/admin/ingredients", {
          params: { page, limit, search, isActive },
        })
        .then((response) => response.data),
    staleTime: 0,
  });
}

export function useIngredient(id: string) {
  return useQuery({
    queryKey: ["ingredient", id],
    queryFn: () =>
      api
        .get<{ data: Ingredient }>(`/admin/ingredients/${id}`)
        .then((response) => response.data.data),
    enabled: Boolean(id),
  });
}

/** Productos cuya receta usa el ingrediente (para el aviso de desactivación). */
export async function getIngredientProducts(
  id: string,
): Promise<{ id: string; name: string }[]> {
  const response = await api.get<{ data: { id: string; name: string }[] }>(
    `/admin/ingredients/${id}/products`,
  );
  return response.data.data;
}

const invalidateIngredientDependents = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["ingredients"] });
  qc.invalidateQueries({ queryKey: ["ingredient"] });
  qc.invalidateQueries({ queryKey: ["branch-ingredients"] });
  qc.invalidateQueries({ queryKey: ["branch-stock"] });
  qc.invalidateQueries({ queryKey: ["admin-products"] });
  qc.invalidateQueries({ queryKey: ["products"] });
  qc.invalidateQueries({ queryKey: ["promotion-product-options"] });
};

export function useCreateIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: IngredientPayload) =>
      api
        .post<{ data: Ingredient }>("/admin/ingredients", payload)
        .then((response) => response.data.data),
    onSuccess: () => invalidateIngredientDependents(qc),
  });
}

export function useUpdateIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & Partial<IngredientPayload>) =>
      api
        .put<{ data: Ingredient }>(`/admin/ingredients/${id}`, payload)
        .then((response) => response.data.data),
    onSuccess: () => invalidateIngredientDependents(qc),
  });
}

export function useDeleteIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/ingredients/${id}`),
    onSuccess: () => invalidateIngredientDependents(qc),
  });
}
