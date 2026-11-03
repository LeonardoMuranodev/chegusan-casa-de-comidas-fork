import type { Paginated } from "./user";

export interface BranchIngredientStock {
  id: string;
  branchId: string;
  stock: number;
  minStockAlert: number;
  isAvailable: boolean;
  branch?: { id: string; name: string };
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  isActive: boolean;
  minStockAlertDefault: number;
  createdAt?: string;
  updatedAt?: string;
  /** Stock del ingrediente en cada sucursal donde está asignado. */
  branchStocks?: BranchIngredientStock[];
}

export interface IngredientPayload {
  name: string;
  unit?: string;
  isActive?: boolean;
  minStockAlertDefault?: number;
  /** Sucursales donde se ofrece el ingrediente. Si se omite, se asignan todas. */
  branchIds?: string[];
}

export interface IngredientsQuery {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

export type IngredientsResponse = Paginated<Ingredient>;
