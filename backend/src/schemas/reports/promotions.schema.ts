import { z } from 'zod';
import { periodQueryFragment } from './period.schema';

/**
 * GET /admin/reports/promotions/more-used — ranking de promociones por uso.
 * Ordena por cantidad de pedidos a los que se aplicó efectivamente la promoción
 * (filas de `order_promotions`).
 */
export const promotionsMoreUsedQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

/**
 * GET /admin/reports/promotions/least-used — ranking de promociones menos elegidas.
 * Ordena ascendentemente por cantidad de pedidos, incluyendo promociones con 0 usos.
 */
export const promotionsLeastUsedQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

/**
 * GET /admin/reports/promotions/top-revenue — ranking de promociones por mayor ingreso.
 * Ordena descendentemente por facturación generada por los pedidos con dicha promoción.
 */
export const promotionsTopRevenueQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

/**
 * GET /admin/reports/promotions/sales-impact — impacto de una promoción en las
 * ventas. Sin promotionId agrega sobre todos los pedidos que usaron alguna
 * promoción. Con branchId filtra por sucursal del pedido.
 */
export const promotionSalesImpactQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
  promotionId: z.string().uuid('El promotionId debe ser un uuid válido.').optional(),
});

export type PromotionsMoreUsedQuery = z.infer<typeof promotionsMoreUsedQuerySchema>;
export type PromotionsLeastUsedQuery = z.infer<typeof promotionsLeastUsedQuerySchema>;
export type PromotionsTopRevenueQuery = z.infer<typeof promotionsTopRevenueQuerySchema>;
export type PromotionSalesImpactQuery = z.infer<typeof promotionSalesImpactQuerySchema>;
