import type { Paginated } from "./user";

export type StockLevel = "ok" | "low_stock" | "out_of_stock";

export interface BranchProductItem {
  id: string;
  branchId: string;
  productId: string;
  stock: number;
  minStockAlert: number;
  isAvailable: boolean;
  stockLevel: StockLevel;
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
