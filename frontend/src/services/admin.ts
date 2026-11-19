import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { AdminUser, AdminUsersQuery, Paginated, Role } from "../types/user";

export function useUsers(query: AdminUsersQuery = {}) {
  const { page = 1, limit = 20, roleId, branchId, isActive, search } = query;
  return useQuery({
    queryKey: ["users", page, limit, roleId, branchId, isActive, search],
    queryFn: () =>
      api
        .get<Paginated<AdminUser>>("/admin/users", {
          params: { page, limit, roleId, branchId, isActive, search },
        })
        .then((response) => response.data),
    staleTime: 0,
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      first_name: string;
      last_name: string;
      phone: string;
      email: string;
      password: string;
      roleId: string;
      branchId?: string | null;
      isActive?: boolean;
      address?: string | null;
    }) =>
      api.post<{ data: AdminUser }>("/admin/users", payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      qc.invalidateQueries({ queryKey: ["branches"] });
      qc.invalidateQueries({ queryKey: ["public-branches"] });
    },
  });
}

export function useSetUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api
        .patch<{ data: AdminUser }>(`/admin/users/${id}/status`, { isActive })
        .then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useRoles() {
  return useQuery({
    queryKey: ["roles"],
    queryFn: () =>
      api.get<{ data: Role[] }>("/admin/roles").then((response) => response.data.data),
    staleTime: 60_000,
  });
}
