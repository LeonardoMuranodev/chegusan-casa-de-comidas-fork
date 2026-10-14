import { z } from 'zod';
import { periodQueryFragment } from './period.schema';

/** GET /admin/reports/branches/sales — ventas agregadas por sucursal. */
export const salesByBranchQuerySchema = z.object({
  ...periodQueryFragment,
});

/**
 * GET /admin/reports/branches/products — productos vendidos por sucursal.
 * Con branchId: ranking de productos de esa sucursal.
 * Sin branchId: comparativa (filas sucursal x producto con ventas).
 */
export const productsByBranchQuerySchema = z.object({
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  ...periodQueryFragment,
});

/** GET /admin/reports/branches/orders-attended — pedidos Entregado por sucursal. */
export const attendedOrdersQuerySchema = z.object({
  ...periodQueryFragment,
});

export type SalesByBranchQuery = z.infer<typeof salesByBranchQuerySchema>;
export type ProductsByBranchQuery = z.infer<typeof productsByBranchQuerySchema>;
export type AttendedOrdersQuery = z.infer<typeof attendedOrdersQuerySchema>;
