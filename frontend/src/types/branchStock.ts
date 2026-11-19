import type { Paginated } from "./user";

export type StockLevel = "ok" | "low_stock" | "out_of_stock";

export interface AvailabilityIngredientBreakdown {
  ingredientId: string;
  ingredientName: string;
  unit: string;
  required: number;
  stock: number;
  availableUnits: number;
}

export interface BranchProductItem {
  id: string;
  branchId: string;
  productId: string;
  stock: number;
  minStockAlert: number;
  isAvailable: boolean;
  stockLevel: StockLevel;
  /** El stock viene de la receta o del modo legacy sin receta. */
  stockSource?: "recipe" | "legacy";
  limitingIngredient?: AvailabilityIngredientBreakdown | null;
  ingredients?: AvailabilityIngredientBreakdown[];
  product: {
    id: string;
    name: string;
    imageUrl: string;
    isAvailable: boolean;
    category?: {
      id: string;
      name: string;
    };
  };
}

export interface BranchStockSummary {
  total: number;
  optimal: number;
  lowStock: number;
  outOfStock: number;
}

export interface BranchStockResponse extends Paginated<BranchProductItem> {
  summary: BranchStockSummary;
}

export interface BranchStockQuery {
  page?: number;
  limit?: number;
  categoryId?: string;
  lowStock?: boolean;
  outOfStock?: boolean;
  optimalStock?: boolean;
  search?: string;
}

export interface UpdateBranchStockPayload {
  stock?: number;
  minStockAlert?: number;
  isAvailable?: boolean;
}

export interface BranchIngredientItem {
  id: string;
  branchId: string;
  ingredientId: string;
  stock: number;
  minStockAlert: number;
  isAvailable: boolean;
  stockLevel: StockLevel;
  ingredient: {
    id: string;
    name: string;
    unit: string;
    isActive: boolean;
  };
}

export interface BranchIngredientsResponse extends Paginated<BranchIngredientItem> {
  summary: BranchStockSummary;
}

export interface BranchIngredientsQuery {
  page?: number;
  limit?: number;
  lowStock?: boolean;
  outOfStock?: boolean;
  optimalStock?: boolean;
  search?: string;
}

export interface UpdateBranchIngredientPayload {
  stock?: number;
  minStockAlert?: number;
  isAvailable?: boolean;
}
