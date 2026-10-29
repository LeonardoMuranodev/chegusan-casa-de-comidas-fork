export interface ProductUnitsDto {
  productId: string;
  name: string;
  unitsSold: number;
  revenue: number;
  /**
   * El producto está desactivado: sigue teniendo ventas históricas, así que el
   * reporte lo incluye en lugar de reportar 0. La interfaz lo marca.
   */
  isInactive: boolean;
}

// ── Reports: Branches (Sucursales) ──────────────────────────────────────

export interface BranchSalesDto {
  branchId: string;
  branchName: string;
  ordersCount: number;
  revenue: number;
  averageTicket: number;
}

export interface BranchSalesTotals {
  ordersCount: number;
  revenue: number;
}

export interface BranchProductDto {
  branchId: string;
  branchName: string;
  productId: string;
  productName: string;
  unitsSold: number;
  revenue: number;
  isInactive: boolean;
}

export interface AttendedOrderDto {
  branchId: string;
  branchName: string;
  attendedCount: number;
}

// ── Reports: Promotions ────────────────────────────────────────────────

export interface PromotionUsageDto {
  promotionId: string;
  name: string;
  type: string;
  ordersCount: number;
  unitsUsed: number;
}

export interface PromotionsMoreUsedResponse {
  data: PromotionUsageDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PromotionsMoreUsedQuery {
  branchId?: string;
  period?: 'day' | 'week' | 'month';
  month?: string;
  week?: number;
  page?: number;
  limit?: number;
}

export interface PromotionsLeastUsedQuery {
  branchId?: string;
  period?: 'day' | 'week' | 'month';
  month?: string;
  week?: number;
  page?: number;
  limit?: number;
}

export interface PromotionRevenueDto {
  promotionId: string;
  name: string;
  type: string;
  ordersCount: number;
  grossRevenue: number;
  discountTotal: number;
  netRevenue: number;
}

export interface PromotionsTopRevenueResponse {
  data: PromotionRevenueDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PromotionsTopRevenueQuery {
  branchId?: string;
  period?: 'day' | 'week' | 'month';
  month?: string;
  week?: number;
  page?: number;
  limit?: number;
}

export interface PromotionSalesImpactResponse {
  promotionId: string | null;
  promotionName: string | null;
  ordersCount: number;
  grossTotal: number;
  discountTotal: number;
  netTotal: number;
  impactPercent: number;
}

export interface PromotionSalesImpactQuery {
  branchId?: string;
  promotionId?: string;
  period?: 'day' | 'week' | 'month';
  month?: string;
  week?: number;
}
