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
