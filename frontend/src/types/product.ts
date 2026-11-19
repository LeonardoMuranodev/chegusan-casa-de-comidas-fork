import type { PublicPromotion } from "./promotion";

export interface CategoryRef {
  id: string;
  name: string;
  imageUrl?: string | null;
}

export type ProductOptionType = "extra" | "remove" | "size" | "flavor";

export interface ProductOption {
  id: string;
  productId?: string;
  type: ProductOptionType;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
  sortOrder: number;
  /** Ingrediente afectado por un extra o una remoción (opcional). */
  ingredientId?: string | null;
  /** Variación de consumo por unidad del producto. */
  quantityDelta?: number;
  ingredient?: {
    id: string;
    name: string;
    unit: string;
  } | null;
}

export interface ProductRecipeItem {
  id?: string;
  productId?: string;
  ingredientId: string;
  quantity: number;
  sortOrder: number;
  ingredient?: {
    id: string;
    name: string;
    unit: string;
    isActive?: boolean;
  };
}

export interface ProductBranchAssignment {
  id: string;
  branchId: string;
  stock: number;
  minStockAlert: number;
  isAvailable: boolean;
  branch?: { id: string; name: string };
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
  /** Sólo en el detalle del producto: personalizaciones configuradas por el admin. */
  options?: ProductOption[];
  /** Sólo en el detalle: receta (ingredientes y cantidades). */
  recipe?: ProductRecipeItem[];
  /** Sólo en el detalle: sucursales donde se ofrece el producto. */
  branchProducts?: ProductBranchAssignment[];
  /** Flag liviano del listado: true si el producto tiene personalizaciones. */
  hasOptions?: boolean;
  /** Flag liviano: true si el producto tiene receta. */
  hasRecipe?: boolean;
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
  /** Calcula stock y filtros para esa sucursal (default: máximo global). */
  branchId?: string;
  isAvailable?: boolean;
  isFeatured?: boolean;
  search?: string;
  stockMax?: number;
  outOfStock?: boolean;
  sort?: "name" | "stock";
  order?: "asc" | "desc";
}

export interface ValidationIssue {
  /** Campo del formulario o del payload que falló la validación. */
  field: string;
  message: string;
  code?: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  issues?: ValidationIssue[];
  details?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  error: ApiErrorPayload;
}
