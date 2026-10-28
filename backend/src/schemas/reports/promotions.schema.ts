import { z } from 'zod';
import { periodQueryFragment } from './period.schema';

/**
 * GET /admin/reports/promotions/more-used — ranking de promociones por uso.
 * Ordena por cantidad de pedidos a los que se aplicó efectivamente la promoción
 * (filas de `order_promotions`).
 */
export const promotionsMoreUsedQuerySchema = z.object({
  ...periodQueryFragment,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

/**
 * GET /admin/reports/promotions/sales-impact — impacto de una promoción en las
 * ventas. Sin promotionId agrega sobre todos los pedidos que usaron alguna
 * promoción.
 */
export const promotionSalesImpactQuerySchema = z.object({
  ...periodQueryFragment,
  promotionId: z.string().uuid('El promotionId debe ser un uuid válido.').optional(),
});

export type PromotionsMoreUsedQuery = z.infer<typeof promotionsMoreUsedQuerySchema>;
export type PromotionSalesImpactQuery = z.infer<typeof promotionSalesImpactQuerySchema>;
