export interface ProductUnitsDto {
  productId: string;
  name: string;
  unitsSold: number;
  revenue: number;
  /**
   * El producto tiene borrado lógico: sigue teniendo ventas históricas, así
   * que el reporte lo incluye en lugar de reportar 0. La interfaz lo marca.
   */
  isDeleted: boolean;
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
  isDeleted: boolean;
}

export interface AttendedOrderDto {
  branchId: string;
  branchName: string;
  attendedCount: number;
}
