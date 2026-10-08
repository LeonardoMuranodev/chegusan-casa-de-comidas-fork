import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { Paginated, Product, ProductOptionType, ProductsQuery } from "../types/product";

export interface AdminProductsQuery extends ProductsQuery {
  page?: number;
  limit?: number;
}

export interface ProductPayload {
  name: string;
  description?: string | null;
  price: number;
  categoryId: string;
  imageUrl?: string | null;
  stock?: number;
  prepTimeMinutes?: number;
  isAvailable?: boolean;
  isFeatured?: boolean;
}

// Admin usa las mismas rutas /products (GET público, POST/PATCH/DELETE protegidos con requireRole administrador)
// Reutiliza backend/src/routes/product.routes.ts
export function useAdminProducts(query: AdminProductsQuery = {}) {
  const {
    page = 1,
    limit = 20,
    categoryId,
    isAvailable,
    search,
    stockMax,
    outOfStock,
    deleted,
    sort,
    order,
  } = query;
  return useQuery({
    queryKey: [
      "admin-products",
      page,
      limit,
      categoryId,
      isAvailable,
      search,
      stockMax,
      outOfStock,
      deleted,
      sort,
      order,
    ],
    queryFn: () =>
      api
        .get<Paginated<Product>>("/products", {
          params: {
            page,
            limit,
            categoryId,
            isAvailable,
            search,
            stockMax,
            outOfStock,
            deleted,
            sort,
            order,
          },
        })
        .then((response) => response.data),
    staleTime: 0,
  });
}

export function useAdminProduct(id: string) {
  return useQuery({
    queryKey: ["admin-product", id],
    queryFn: () => api.get<{ data: Product }>(`/products/${id}`).then((response) => response.data.data),
    enabled: Boolean(id),
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProductPayload) =>
      api.post<{ data: Product }>("/products", payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & Partial<ProductPayload>) =>
      api.patch<{ data: Product }>(`/products/${id}`, payload).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["admin-product"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product"] });
    },
  });
}

export interface ProductOptionInput {
  type: ProductOptionType;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
  sortOrder: number;
}

/**
 * Reemplaza el conjunto de personalizaciones del producto (PUT = reemplazo
 * total: las opciones que no vienen en la lista se eliminan).
 */
export function useUpdateProductOptions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, options }: { id: string; options: ProductOptionInput[] }) =>
      api
        .put<{ data: Product }>(`/products/${id}/options`, { options })
        .then((response) => response.data.data),
    onSuccess: (product) => {
      qc.invalidateQueries({ queryKey: ["admin-product", product.id] });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["product", product.id] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`).then(() => undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useSetProductAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      api
        .patch<{ data: Product }>(`/products/${id}/status`, { isAvailable })
        .then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useRestoreProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.post<{ data: Product }>(`/products/${id}/restore`).then((response) => response.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
