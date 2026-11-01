import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { Paginated, Product, ProductsQuery } from "../types/product";
import { ApiError, api } from "./api";

const DEFAULT_LIMIT = 12;

export function useProducts(
  filters: Omit<ProductsQuery, "page" | "limit"> = {},
  limit: number = DEFAULT_LIMIT,
) {
  return useInfiniteQuery<Paginated<Product>>({
    queryKey: ["products", filters, limit],
    queryFn: ({ pageParam }) =>
      api
        .get<Paginated<Product>>("/products", {
          params: {
            ...filters,
            page: pageParam,
            limit,
          },
        })
        .then((res) => res.data),
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination;
      return page < totalPages ? page + 1 : undefined;
    },
    initialPageParam: 1,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () =>
      api
        .get<{ data: Product }>(`/products/${id}`)
        .then((res) => res.data.data),
    enabled: Boolean(id),
    retry: (count, err) => {
      if (err instanceof ApiError && err.status === 404) return false;
      return count < 2;
    },
  });
}
