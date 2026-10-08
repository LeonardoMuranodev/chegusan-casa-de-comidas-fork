import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { Category, CategoriesQuery, CategoryPayload } from "../types/category";
import type { Paginated } from "../types/user";

export function useCategories(query: CategoriesQuery = {}) {
  const { page = 1, limit = 20, isActive, search, deleted } = query;
  return useQuery({
    queryKey: ["categories", page, limit, isActive, search, deleted],
    queryFn: () =>
      api.get<Paginated<Category>>("/admin/categories", { params: { page, limit, isActive, search, deleted } }).then((response) => response.data),
    staleTime: 0,
  });
}

export function usePublicCategories(query: CategoriesQuery = {}) {
  const { page = 1, limit = 100, isActive, search, deleted } = query;
  return useQuery({
    queryKey: ["public-categories", page, limit, isActive, search, deleted],
    queryFn: () =>
      api.get<Paginated<Category>>("/categories", { params: { page, limit, isActive, search, deleted } }).then((response) => response.data),
    staleTime: 60_000,
  });
}

export function useCategory(id: string) {
  return useQuery({
    queryKey: ["category", id],
    queryFn: () => api.get<{ data: Category }>(`/admin/categories/${id}`).then((response) => response.data.data),
    enabled: Boolean(id),
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CategoryPayload) =>
      api.post<{ data: Category }>("/admin/categories", payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      qc.invalidateQueries({ queryKey: ["public-categories"] });
    },
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & Partial<CategoryPayload>) =>
      api.patch<{ data: Category }>(`/admin/categories/${id}`, payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      qc.invalidateQueries({ queryKey: ["category"] });
      qc.invalidateQueries({ queryKey: ["public-categories"] });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/categories/${id}`).then(() => undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      qc.invalidateQueries({ queryKey: ["public-categories"] });
    },
  });
}

export function useSetCategoryActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api
        .patch<{ data: Category }>(`/admin/categories/${id}/status`, { isActive })
        .then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      qc.invalidateQueries({ queryKey: ["public-categories"] });
    },
  });
}

export function useRestoreCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.post<{ data: Category }>(`/admin/categories/${id}/restore`).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      qc.invalidateQueries({ queryKey: ["public-categories"] });
    },
  });
}
