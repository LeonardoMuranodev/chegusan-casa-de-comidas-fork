import type { Paginated } from "./product";

export const PROMOTION_TYPES = ["two_for_one", "off_15", "happy_hour", "combo"] as const;
export type PromotionType = (typeof PROMOTION_TYPES)[number];

export const PROMOTION_TYPE_LABELS: Record<string, string> = {
  two_for_one: "2x1",
  off_15: "15% OFF",
  happy_hour: "HAPPY HOUR",
  combo: "COMBO",
  birthday: "CUMPLEAÑOS",
  coupon: "CUPÓN",
};

export const PROMOTION_TYPE_COLORS: Record<PromotionType, string> = {
  two_for_one: "brand",
  off_15: "gray",
  happy_hour: "sun",
  combo: "cyan",
};

export const DAY_LABELS: Record<number, string> = {
  0: "Dom",
  1: "Lun",
  2: "Mar",
  3: "Mié",
  4: "Jue",
  5: "Vie",
  6: "Sáb",
};

export const DAY_FULL: Record<number, string> = {
  0: "Domingo",
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
};

export const DAY_ORDER = [0, 1, 2, 3, 4, 5, 6];

export interface PromotionProductRef {
  id: string;
  name: string;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
}

/** Producto que conforma un combo. Sólo lo expone el backend para type 'combo'. */
export interface PublicPromotionProduct {
  id: string;
  name: string;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  stock: number;
  hasOptions: boolean;
}

export interface PublicPromotion {
  id: string;
  name: string;
  type: PromotionType;
  description: string | null;
  discountPercent: number | null;
  validDays: number[];
  startTime: string;
  endTime: string;
  imageUrl: string | null;
  isLive: boolean;
  /** Presente sólo en promociones de tipo 'combo'. */
  products?: PublicPromotionProduct[];
}

export interface Promotion {
  id: string;
  name: string;
  type: PromotionType;
  description: string | null;
  discountPercent: number | null;
  validDays: number[];
  startTime: string;
  endTime: string;
  imageUrl: string | null;
  isActive: boolean;
  /** Sucursal de la promoción. `null` = global (todas las sucursales). */
  branchId: string | null;
  branch?: { id: string; name: string } | null;
  products?: PromotionProductRef[];
  createdAt: string;
  updatedAt: string;
}

export interface PromotionsQuery {
  page?: number;
  limit?: number;
  isActive?: boolean;
  search?: string;
  branchId?: string;
}

export interface PromotionPayload {
  name: string;
  type: PromotionType;
  description?: string | null;
  discountPercent?: number | null;
  validDays: number[];
  startTime: string;
  endTime: string;
  imageUrl?: string | null;
  isActive?: boolean;
  branchId?: string | null;
  productIds: string[];
}

export type { Paginated };