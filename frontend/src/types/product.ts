import type { PublicPromotion } from "./promotion";

export interface CategoryRef {
  id: string;
  name: string;
  imageUrl?: string | null;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string;
  stock: number;
  prepTimeMinutes?: number;
  isAvailable: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  category?: CategoryRef;
  promotions?: PublicPromotion[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: Pagination;
}

export interface ProductsQuery {
  page?: number;
  limit?: number;
  categoryId?: string;
  isAvailable?: boolean;
  isFeatured?: boolean;
  search?: string;
  stockMax?: number;
  outOfStock?: boolean;
  deleted?: boolean;
  sort?: "name" | "stock";
  order?: "asc" | "desc";
}

export interface ApiErrorPayload {
  code: string;
  message: string;
}

export interface ApiErrorResponse {
  error: ApiErrorPayload;
}
