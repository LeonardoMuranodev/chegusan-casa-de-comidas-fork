import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { Branch, BranchesQuery, BranchPayload } from "../types/branch";
import type { Paginated } from "../types/user";

// Admin: requiere rol administrador (GET /admin/branches)
export function useBranches(query: BranchesQuery = {}) {
  const { page = 1, limit = 20, isActive, search, deleted } = query;
  return useQuery({
    queryKey: ["branches", page, limit, isActive, search, deleted],
    queryFn: () =>
      api
        .get<Paginated<Branch>>("/admin/branches", { params: { page, limit, isActive, search, deleted } })
        .then((response) => response.data),
    staleTime: 0,
  });
}

// Público: cualquiera puede ver sucursales activas (GET /branches) — para home y ver asignada
export function usePublicBranches(query: BranchesQuery = {}) {
  const { page = 1, limit = 20, isActive, search, deleted } = query;
  return useQuery({
    queryKey: ["public-branches", page, limit, isActive, search, deleted],
    queryFn: () =>
      api
        .get<Paginated<Branch>>("/branches", { params: { page, limit, isActive, search, deleted } })
        .then((response) => response.data),
    staleTime: 60_000,
  });
}

export function useBranch(id: string) {
  return useQuery({
    queryKey: ["branch", id],
    queryFn: () => api.get<{ data: Branch }>(`/admin/branches/${id}`).then((response) => response.data.data),
    enabled: Boolean(id),
  });
}

export function useCreateBranch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: BranchPayload) =>
      api.post<{ data: Branch }>("/admin/branches", payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branches"] });
      qc.invalidateQueries({ queryKey: ["public-branches"] });
    },
  });
}

export function useUpdateBranch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & Partial<BranchPayload>) =>
      api.patch<{ data: Branch }>(`/admin/branches/${id}`, payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branches"] });
      qc.invalidateQueries({ queryKey: ["branch"] });
      qc.invalidateQueries({ queryKey: ["public-branches"] });
    },
  });
}

export function useDeleteBranch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/branches/${id}`).then(() => undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branches"] });
      qc.invalidateQueries({ queryKey: ["public-branches"] });
    },
  });
}

export function useSetBranchActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api
        .patch<{ data: Branch }>(`/admin/branches/${id}/status`, { isActive })
        .then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branches"] });
      qc.invalidateQueries({ queryKey: ["public-branches"] });
    },
  });
}

export function useRestoreBranch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.post<{ data: Branch }>(`/admin/branches/${id}/restore`).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branches"] });
      qc.invalidateQueries({ queryKey: ["public-branches"] });
    },
  });
}
