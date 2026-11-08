import { z } from 'zod';
import { periodQueryFragment } from './period.schema';

/** GET /admin/reports/orders/by-branch — pedidos por sucursal. */
export const ordersByBranchQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
});

/** GET /admin/reports/orders/by-status — pedidos por estado. */
export const ordersByStatusQuerySchema = z.object({
  ...periodQueryFragment,
});

/** GET /admin/reports/orders/by-day — pedidos por día. */
export const ordersByDayQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
});

/** GET /admin/reports/orders/avg-delivery-time — tiempo promedio de entrega. */
export const avgDeliveryTimeQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
});

/** GET /admin/reports/orders/status-times — tiempos entre cambios de estado. */
export const orderStatusTimesQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
});

/** GET /admin/reports/orders/cancelled — pedidos cancelados. */
export const cancelledOrdersQuerySchema = z.object({
  ...periodQueryFragment,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  branchId: z.string().uuid('El branchId debe ser un uuid válido.').optional(),
});

export type OrdersByBranchQuery = z.infer<typeof ordersByBranchQuerySchema>;
export type OrdersByStatusQuery = z.infer<typeof ordersByStatusQuerySchema>;
export type OrdersByDayQuery = z.infer<typeof ordersByDayQuerySchema>;
export type AvgDeliveryTimeQuery = z.infer<typeof avgDeliveryTimeQuerySchema>;
export type OrderStatusTimesQuery = z.infer<typeof orderStatusTimesQuerySchema>;
export type CancelledOrdersQuery = z.infer<typeof cancelledOrdersQuerySchema>;