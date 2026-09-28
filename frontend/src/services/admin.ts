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

export function useUser(id: string) {
  return useQuery({
    queryKey: ["user", id],
    queryFn: () =>
      api.get<{ data: AdminUser }>(`/admin/users/${id}`).then((response) => response.data.data),
    enabled: Boolean(id),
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
    },
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      first_name?: string;
      last_name?: string;
      phone?: string;
      email?: string;
      password?: string;
      roleId?: string;
      branchId?: string | null;
      isActive?: boolean;
      address?: string | null;
    }) =>
      api.patch<{ data: AdminUser }>(`/admin/users/${id}`, payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      qc.invalidateQueries({ queryKey: ["user"] });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.delete(`/admin/users/${id}`).then(() => undefined),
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

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string }) =>
      api.post<{ data: Role }>("/admin/roles", payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}

export function useUpdateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      api.patch<{ data: Role }>(`/admin/roles/${id}`, { name }).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.delete(`/admin/roles/${id}`).then(() => undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}
